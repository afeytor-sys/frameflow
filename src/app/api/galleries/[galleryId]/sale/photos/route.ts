import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createWatermarkedCopy, loadWatermark } from '@/lib/watermark'
import { DeleteObjectCommand } from '@aws-sdk/client-s3'
import { r2, R2_BUCKET, extractR2Key } from '@/lib/r2'
import type { WatermarkPosition } from '@/lib/gallerySales'

export const runtime = 'nodejs'
export const maxDuration = 120

const MAX_PER_CALL = 6

// POST /api/galleries/[galleryId]/sale/photos   Body: { photoIds: string[], forSale: boolean, regenerate?: boolean }
// Marks photos as for sale (and builds their watermarked preview) or takes
// them off sale. The dashboard calls it in small batches to show progress.
export async function POST(req: NextRequest, { params }: { params: Promise<{ galleryId: string }> }) {
  const { galleryId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null) as { photoIds?: unknown; forSale?: unknown; regenerate?: unknown } | null
  const photoIds = Array.isArray(body?.photoIds) ? body!.photoIds.filter((x): x is string => typeof x === 'string') : []
  if (photoIds.length === 0 || photoIds.length > MAX_PER_CALL) {
    return NextResponse.json({ error: `1–${MAX_PER_CALL} Fotos pro Anfrage` }, { status: 400 })
  }
  const forSale = body?.forSale === true

  const admin = createServiceClient()
  const { data: gallery } = await admin.from('galleries').select('id, photographer_id').eq('id', galleryId).maybeSingle()
  if (!gallery || gallery.photographer_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  if (!forSale) {
    const { error } = await admin.from('photos').update({ for_sale: false }).eq('gallery_id', galleryId).in('id', photoIds)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ updated: photoIds.map(id => ({ id, for_sale: false })) })
  }

  const { data: photographer } = await admin
    .from('photographers')
    .select('watermark_url, watermark_position, watermark_opacity, watermark_scale')
    .eq('id', user.id)
    .single()
  if (!photographer?.watermark_url) {
    return NextResponse.json({ error: 'no_watermark' }, { status: 409 })
  }

  const { data: photos } = await admin
    .from('photos')
    .select('id, storage_url, watermarked_url, media_type')
    .eq('gallery_id', galleryId)
    .in('id', photoIds)

  const mark = await loadWatermark(photographer.watermark_url)
  const settings = {
    url: photographer.watermark_url,
    position: (photographer.watermark_position || 'center') as WatermarkPosition,
    opacity: photographer.watermark_opacity ?? 40,
    scale: photographer.watermark_scale ?? 40,
  }

  const updated: { id: string; for_sale: boolean; watermarked_url: string | null }[] = []
  const failed: string[] = []
  for (const p of photos ?? []) {
    if (p.media_type === 'video') { failed.push(p.id); continue }
    try {
      const previous = p.watermarked_url as string | null
      let url = previous
      if (!url || body?.regenerate === true) url = await createWatermarkedCopy(p.storage_url, galleryId, mark, settings)
      const { error } = await admin.from('photos').update({ for_sale: true, watermarked_url: url }).eq('id', p.id)
      if (error) throw error
      if (previous && previous !== url) {
        const oldKey = extractR2Key(previous)
        if (oldKey) await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: oldKey })).catch(() => {})
      }
      updated.push({ id: p.id, for_sale: true, watermarked_url: url })
    } catch (err) {
      console.error('[sale/photos] watermark failed', p.id, err)
      failed.push(p.id)
    }
  }
  // ZIP links sent before these photos went on sale still contain the
  // originals: let them expire so nobody downloads unpaid photos from them.
  if (updated.length > 0) {
    const now = new Date().toISOString()
    const { error: expErr } = await admin
      .from('gallery_download_jobs')
      .update({ expires_at: now, token_expires_at: now })
      .eq('gallery_id', galleryId)
      .gt('token_expires_at', now)
    if (expErr) console.error('[sale/photos] expire download links failed', expErr)
  }

  return NextResponse.json({ updated, failed })
}
