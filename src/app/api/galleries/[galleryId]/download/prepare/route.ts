import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sendDownloadReadyEmail } from '@/lib/downloadEmail'
import { waitUntil } from '@vercel/functions'
import { ZIP_FALLBACK, isZipServerDown } from '@/lib/zipFallback'

export const maxDuration = 10

// A processing job that hasn't reached 'ready' after 10 min is considered stuck.
// maxDuration on the worker is 300 s (5 min), so 10 min gives generous margin.
const STUCK_THRESHOLD_MS = 10 * 60 * 1000

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ galleryId: string }> },
) {
  const { galleryId } = await params
  const body = await req.json().catch(() => ({})) as { email?: string; isGuest?: boolean }
  const email = (body.email ?? '').trim()
  const isGuest = !!body.isGuest

  if (!email || !email.includes('@')) {
    return Response.json({ error: 'Valid email required' }, { status: 400 })
  }

  const supabase = await createClient()
  const service = createServiceClient()

  const { data: gallery } = await supabase
    .from('galleries')
    .select('id, title, download_enabled')
    .eq('id', galleryId)
    .single()

  if (!gallery) return Response.json({ error: 'Gallery not found' }, { status: 404 })
  if (!gallery.download_enabled) return Response.json({ error: 'Download not enabled' }, { status: 403 })
  // The photographer can switch off the "Alle Fotos herunterladen" ZIP alone.
  // Read on its own so a missing column (migration 118 not run) means "on".
  const { data: zipCfg } = await service.from('galleries').select('zip_download_enabled').eq('id', galleryId).maybeSingle()
  if (zipCfg?.zip_download_enabled === false) return Response.json({ error: 'ZIP download not enabled' }, { status: 403 })

  // download_count is now incremented atomically by DB trigger (084_gallery_download_count_trigger)
  // when gallery_download_jobs.status becomes 'ready' — no manual increment needed here.

  const downloadToken = crypto.randomUUID()
  const tokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const now = new Date().toISOString()
  const stuckCutoff = new Date(Date.now() - STUCK_THRESHOLD_MS).toISOString()

  const base =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  // Galleries that sell photos: always build a fresh ZIP with the Vercel
  // worker, which leaves out photos that are not paid. A ZIP built earlier
  // (before photos were marked for sale or unlocked) must not be reused, and
  // the external ZIP worker is not trusted to apply the sale filter.
  const { count: saleCount } = await service
    .from('photos')
    .select('id', { count: 'exact', head: true })
    .eq('gallery_id', galleryId)
    .eq('for_sale', true)
  const sellsPhotos = (saleCount ?? 0) > 0

  let cfWorkerUrl = sellsPhotos ? undefined : process.env.CF_WORKER_URL?.trim()
  const triggerWorker = (jobId: string) => {
    const url = cfWorkerUrl
      ? cfWorkerUrl
      : `${base}/api/galleries/${galleryId}/download/worker`
    const body = cfWorkerUrl
      ? JSON.stringify({ jobId, galleryId })
      : JSON.stringify({ jobId })
    console.log(`[prepare] triggering ${cfWorkerUrl ? 'CF Worker' : 'Vercel worker'} jobId=${jobId}`)
    return fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.INTERNAL_TOKEN ?? ''}`,
      },
      body,
    }).catch(err => console.error('[prepare] worker trigger failed:', err))
  }

  // ── 1. ZIPs already exist — create a new independent job for this client ──
  // Each client gets their own token/link. Previous clients' links stay valid.
  // The existing R2 ZIP files are reused — no reprocessing needed.
  // Scoped by is_guest: a guest (public-only) ZIP must never be reused for an
  // owner request and vice versa, otherwise a guest could receive a stale ZIP
  // built before some photos were marked private, or an owner could receive
  // an incomplete one missing private photos.
  const { data: readyJob } = await service
    .from('gallery_download_jobs')
    .select('id, parts')
    .eq('gallery_id', galleryId)
    .eq('is_guest', isGuest)
    .eq('status', 'ready')
    .gt('expires_at', now)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (readyJob && !sellsPhotos) {
    console.log(`[prepare] ZIPs exist — creating new job for ${email} (source: ${readyJob.id})`)

    // Resolve parts from new table or legacy JSONB
    let existingParts: Array<{ part_number: number; total_parts: number; name: string; key: string; photo_count: number }> =
      Array.isArray(readyJob.parts) ? readyJob.parts : []

    if (existingParts.length === 0) {
      const { data: partRows } = await service
        .from('gallery_download_parts')
        .select('part_number, total_parts, part_name, r2_key, photo_count')
        .eq('job_id', readyJob.id)
        .eq('status', 'done')
        .order('part_number', { ascending: true })

      if (partRows?.length) {
        existingParts = partRows.map(r => ({
          part_number: r.part_number,
          total_parts: r.total_parts,
          name: r.part_name,
          key: r.r2_key,
          photo_count: r.photo_count,
        }))
      }
    }

    const { data: newJob } = await service
      .from('gallery_download_jobs')
      .insert({
        gallery_id: galleryId,
        is_guest: isGuest,
        status: 'ready',
        expires_at: tokenExpiresAt,
        email,
        download_token: downloadToken,
        token_expires_at: tokenExpiresAt,
        parts: existingParts.length > 0 ? existingParts : null,
        processed_parts: existingParts.length,
        total_parts: existingParts.length,
      })
      .select('id')
      .single()

    const partCount = existingParts.length || 1
    waitUntil(sendDownloadReadyEmail(galleryId, email, downloadToken, partCount).catch(console.error))
    return Response.json({ jobId: newJob?.id ?? readyJob.id, downloadToken, reused: true })
  }

  // ── 2. Active job — worker is still running, update email/token and wait ─
  const { data: activeJob } = await service
    .from('gallery_download_jobs')
    .select('id')
    .eq('gallery_id', galleryId)
    .eq('is_guest', isGuest)
    .in('status', ['pending', 'processing'])
    .gt('expires_at', now)
    .gt('created_at', stuckCutoff)   // younger than 10 min → still running
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (activeJob && !sellsPhotos) {
    console.log(`[prepare] job ${activeJob.id} still active — updating email/token`)
    await service
      .from('gallery_download_jobs')
      .update({ email, download_token: downloadToken, token_expires_at: tokenExpiresAt })
      .eq('id', activeJob.id)
    return Response.json({ jobId: activeJob.id, downloadToken, reused: true })
  }

  // ── 3. Stuck jobs — pending/processing > 10 min with no result → retire ──
  // Resuming one does not work: the CF Worker skips a job whose parts already
  // exist and never re-queues the unfinished ones (e.g. after the ZIP server
  // restarted mid-job), so the job would sit in 'processing' forever. Mark
  // them failed and build a fresh job below.
  const { data: stuckJobs } = await service
    .from('gallery_download_jobs')
    .update({ status: 'failed', error: 'stuck — replaced by a fresh job' })
    .eq('gallery_id', galleryId)
    .eq('is_guest', isGuest)
    .in('status', ['pending', 'processing'])
    .lt('created_at', stuckCutoff)   // older than 10 min → stuck
    .select('id')

  if (stuckJobs?.length) {
    console.log(`[prepare] retired ${stuckJobs.length} stuck job(s): ${stuckJobs.map(j => j.id).join(', ')}`)
  }

  // ── 4. No usable job → create fresh ──────────────────────────────────────
  // If the external ZIP server is failing, build on Vercel right away.
  const useFallback = !!cfWorkerUrl && await isZipServerDown(service)
  if (useFallback) cfWorkerUrl = undefined

  const { data: job, error: insertErr } = await service
    .from('gallery_download_jobs')
    .insert({
      gallery_id: galleryId,
      is_guest: isGuest,
      status: 'pending',
      error: useFallback ? ZIP_FALLBACK : null,
      expires_at: tokenExpiresAt,
      email,
      download_token: downloadToken,
      token_expires_at: tokenExpiresAt,
    })
    .select('id')
    .single()

  if (insertErr || !job) {
    console.error('[prepare] insert error:', insertErr)
    return Response.json({ error: 'Could not create download job', detail: insertErr?.message }, { status: 500 })
  }

  console.log(`[prepare] fresh job ${job.id} — triggering worker`)
  waitUntil(triggerWorker(job.id))

  return Response.json({ jobId: job.id, downloadToken })
}
