/**
 * Fallback for gallery ZIPs when the external ZIP server (CF Worker → Railway)
 * fails. Without it a failed job stayed failed and the client never got the
 * download email. The Vercel worker route builds the same ZIP and sends it.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

/** Error the CF Worker writes on a job once all its retries are used up. */
export const ZIP_SERVER_FAILED = 'Part permanently failed'
/** Marker on jobs handed over to the Vercel worker. */
export const ZIP_FALLBACK = 'zip-server failed — built by fallback'

/** Failed jobs are only rescued while the client is plausibly still waiting. */
export const RESCUE_WINDOW_MS = 6 * 60 * 60 * 1000
const SERVER_DOWN_WINDOW_MS = 3 * 24 * 60 * 60 * 1000

export function willBeRescued(
  job: { status: string; error: string | null; created_at: string },
  now = Date.now(),
): boolean {
  return job.status === 'failed'
    && !!job.error?.startsWith(ZIP_SERVER_FAILED)
    && now - new Date(job.created_at).getTime() < RESCUE_WINDOW_MS
}

/** True when the ZIP server failed recently and has not finished a ZIP since. */
export async function isZipServerDown(service: SupabaseClient): Promise<boolean> {
  const since = new Date(Date.now() - SERVER_DOWN_WINDOW_MS).toISOString()
  const { data: failure } = await service
    .from('gallery_download_jobs')
    .select('created_at')
    .or(`error.like."${ZIP_SERVER_FAILED}*",error.eq."${ZIP_FALLBACK}"`)
    .gt('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!failure) return false

  const { count } = await service
    .from('gallery_download_parts')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'done')
    .gt('completed_at', failure.created_at)
  return !count
}
