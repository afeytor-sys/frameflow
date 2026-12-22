import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createWatermarkedCopy, loadWatermark } from '@/lib/watermark'
import type { WatermarkPosition } from '@/lib/gallerySales'

export const runtime = 'nodejs'
export const maxDuration = 300

/** Stop starting new photos after this long, so the run ends well before maxDuration. */
const TIME_BUDGET_MS = 230_000
const MAX_PHOTOS_PER_RUN = 60

// Runs every 5 minutes. Galleries created through the partner API (they have a
// row in gallery_external_refs, e.g. Berlin Frames bookings) sell their photos:
// every new photo is put on sale with the photographer's watermark, just like
// "Zum Verkauf" in the dashboard. Free picks and purchases then unlock them.
// Skipped: galleries without prices (everything already paid), galleries whose
// client bought the complete gallery, videos, and photographers without a
// watermark. Galleries made in the dashboard are never touched.
export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const started = Date.now()
  const admin = createServiceClient()

  const { data: refs, error: refsError } = await admin
    .from('gallery_external_refs')
    .select('gallery_id, galleries!inner(id, photographer_id, status, sale_price_cents, sale_bundle_price_cents)')
    .neq('galleries.status', 'expired')
  if (refsError) {
    console.error('[partner-sale-photos] refs', refsError.message)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }

  type Gallery = { id: string; photographer_id: string; sale_price_cents: number | null; sale_bundle_price_cents: number | null }
  const selling = (refs ?? [])
    .map(r => (Array.isArray(r.galleries) ? r.galleries[0] : r.galleries) as Gallery | null)
    .filter((g): g is Gallery => !!g && (g.sale_price_cents != null || g.sale_bundle_price_cents != null))
  if (selling.length === 0) return NextResponse.json({ ok: true, marked: 0 })

  // Photos waiting to be put on sale.
  const { data: photos, error: photosError } = await admin
    .from('photos')
    .select('id, gallery_id, storage_url')
    .in('gallery_id', selling.map(g => g.id))
    .eq('for_sale', false)
    .eq('sale_unlocked', false)
    .neq('media_type', 'video')
    .limit(MAX_PHOTOS_PER_RUN)
  if (photosError) {
    console.error('[partner-sale-photos] photos', photosError.message)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
  if (!photos?.length) return NextResponse.json({ ok: true, marked: 0 })

  // Whoever bought the complete gallery keeps everything as it is.
  const waitingIds = [...new Set(photos.map(p => p.gallery_id as string))]
  const { data: bundles } = await admin
    .from('gallery_orders')
    .select('gallery_id')
    .in('gallery_id', waitingIds)
    .eq('status', 'paid')
    .eq('is_bundle', true)
  const boughtAll = new Set((bundles ?? []).map(b => b.gallery_id as string))

  const byId = new Map(selling.map(g => [g.id, g]))
  const marks = new Map<string, { png: Buffer; settings: Parameters<typeof createWatermarkedCopy>[3] } | null>()
  async function markFor(photographerId: string) {
    if (marks.has(photographerId)) return marks.get(photographerId)!
    const { data: p } = await admin
      .from('photographers')
      .select('watermark_url, watermark_position, watermark_opacity, watermark_scale')
      .eq('id', photographerId)
      .single()
    let value: { png: Buffer; settings: Parameters<typeof createWatermarkedCopy>[3] } | null = null
    if (p?.watermark_url) {
      value = {
        png: await loadWatermark(p.watermark_url),
        settings: {
          url: p.watermark_url,
          position: (p.watermark_position || 'center') as WatermarkPosition,
          opacity: p.watermark_opacity ?? 40,
          scale: p.watermark_scale ?? 40,
        },
      }
    } else {
      console.warn('[partner-sale-photos] no watermark for photographer', photographerId)
    }
    marks.set(photographerId, value)
    return value
  }

  let marked = 0
  const failed: string[] = []
  const touched = new Set<string>()
  for (const photo of photos) {
    if (Date.now() - started > TIME_BUDGET_MS) break
    const gallery = byId.get(photo.gallery_id as string)
    if (!gallery || boughtAll.has(gallery.id)) continue
    try {
      const mark = await markFor(gallery.photographer_id)
      if (!mark) continue
      const url = await createWatermarkedCopy(photo.storage_url as string, gallery.id, mark.png, mark.settings)
      // Only if nobody unlocked it in the meantime.
      const { error } = await admin
        .from('photos')
        .update({ for_sale: true, watermarked_url: url })
        .eq('id', photo.id)
        .eq('for_sale', false)
        .eq('sale_unlocked', false)
      if (error) throw error
      marked++
      touched.add(gallery.id)
    } catch (err) {
      console.error('[partner-sale-photos] watermark failed', photo.id, err)
      failed.push(photo.id as string)
    }
  }

  // ZIP links made before these photos went on sale still hold the originals.
  if (touched.size > 0) {
    const now = new Date().toISOString()
    const { error } = await admin
      .from('gallery_download_jobs')
      .update({ expires_at: now, token_expires_at: now })
      .in('gallery_id', [...touched])
      .gt('token_expires_at', now)
    if (error) console.error('[partner-sale-photos] expire download links failed', error.message)
  }

  return NextResponse.json({ ok: true, marked, failed: failed.length })
}
