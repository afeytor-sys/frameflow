import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { waitUntil } from '@vercel/functions'
import { RESCUE_WINDOW_MS, ZIP_FALLBACK, ZIP_SERVER_FAILED } from '@/lib/zipFallback'

export const maxDuration = 60

// Runs every 10 minutes. Finds download jobs stuck in 'processing' or 'pending'
// for > 6 minutes and re-triggers the worker so they resume automatically.
// Jobs the external ZIP server gave up on are rebuilt by the Vercel worker.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()
  const now = new Date().toISOString()
  // Jobs older than 6 min that haven't finished — the worker had 5 min to run
  const stuckCutoff = new Date(Date.now() - 6 * 60 * 1000).toISOString()

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://fotonizer.com'
  const rescued = await rescueFailedJobs(supabase, base, stuckCutoff)

  // Only resume 'pending' jobs — the worker changes status to 'processing' within
  // seconds of being triggered, so any job still 'pending' after 6 min is truly stuck.
  // 'processing' jobs may still be actively running (Vercel worker has 5-min limit);
  // the /prepare route already handles stuck processing jobs when the user re-clicks.
  const { data: stuckJobs } = await supabase
    .from('gallery_download_jobs')
    .select('id, gallery_id, status, processed_parts, total_parts')
    .eq('status', 'pending')
    .is('error', null)   // fallback jobs are handled above
    .gt('expires_at', now)
    .lt('created_at', stuckCutoff)
    .limit(5)

  if (!stuckJobs?.length) {
    return NextResponse.json({ ok: true, resumed: 0, rescued })
  }

  const cfWorkerUrl = process.env.CF_WORKER_URL?.trim()
  let resumed = 0

  for (const job of stuckJobs) {
    // Job is already 'pending' — just trigger the worker directly

    const url = cfWorkerUrl
      ? cfWorkerUrl
      : `${base}/api/galleries/${job.gallery_id}/download/worker`
    const body = cfWorkerUrl
      ? JSON.stringify({ jobId: job.id, galleryId: job.gallery_id })
      : JSON.stringify({ jobId: job.id })

    console.log(`[cron/resume] triggering worker for job=${job.id} parts=${job.processed_parts}/${job.total_parts}`)

    waitUntil(fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.INTERNAL_TOKEN ?? ''}`,
      },
      body,
    }).catch(err => console.error(`[cron/resume] trigger failed for ${job.id}:`, err)))

    resumed++
  }

  return NextResponse.json({ ok: true, resumed, rescued, checked: stuckJobs.length })
}

async function rescueFailedJobs(
  supabase: ReturnType<typeof createServiceClient>,
  base: string,
  stuckCutoff: string,
): Promise<number> {
  const since = new Date(Date.now() - RESCUE_WINDOW_MS).toISOString()

  // Claim jobs the ZIP server gave up on. A failure inside the Vercel worker
  // writes its own error, so a job is never claimed here twice.
  const { data: failed, error: failedErr } = await supabase
    .from('gallery_download_jobs')
    .update({ status: 'processing', error: ZIP_FALLBACK })
    .eq('status', 'failed')
    .like('error', `${ZIP_SERVER_FAILED}%`)
    .is('email_sent_at', null)
    .gt('created_at', since)
    .select('id, gallery_id')
  if (failedErr) console.error('[cron/rescue] claim failed:', failedErr.message)

  // Fallback jobs cut off by the 5-min function limit: the worker skips the
  // parts it already uploaded. Runs are 10 min apart, so none is still active.
  const { data: cutOff } = await supabase
    .from('gallery_download_jobs')
    .select('id, gallery_id')
    .in('status', ['pending', 'processing'])
    .eq('error', ZIP_FALLBACK)
    .gt('created_at', since)
    .lt('created_at', stuckCutoff)

  const jobs = new Map([...(failed ?? []), ...(cutOff ?? [])].map(j => [j.id, j]))
  for (const job of jobs.values()) {
    console.log(`[cron/rescue] building job=${job.id} on Vercel`)
    waitUntil(fetch(`${base}/api/galleries/${job.gallery_id}/download/worker`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.INTERNAL_TOKEN ?? ''}`,
      },
      body: JSON.stringify({ jobId: job.id }),
    }).catch(err => console.error(`[cron/rescue] trigger failed for ${job.id}:`, err)))
  }
  return jobs.size
}
