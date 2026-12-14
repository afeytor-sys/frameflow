// Server-only: burns the photographer's watermark into a preview copy of a
// photo and stores it in R2. The copy is capped at PREVIEW_EDGE pixels, so
// even a cropped screenshot is not print quality.
import sharp from 'sharp'
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { r2, R2_BUCKET, getR2PublicUrl, extractR2Key } from '@/lib/r2'
import { DENSE_WATERMARK_ANGLE, denseWatermarkCenters, tileWatermarkOrigins, type WatermarkPosition } from '@/lib/gallerySales'

const PREVIEW_EDGE = 2000

export type WatermarkSettings = {
  url: string
  position: WatermarkPosition
  opacity: number // 5–100
  scale: number // 10–100, % of the photo width
}

async function readR2(url: string): Promise<Buffer> {
  const key = extractR2Key(url)
  if (!key) throw new Error(`Not an R2 URL: ${url}`)
  const res = await r2.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }))
  const bytes = await res.Body!.transformToByteArray()
  return Buffer.from(bytes)
}

/** Watermark PNG resized to `width` with its alpha scaled by opacity. */
async function prepareMark(markPng: Buffer, width: number, opacity: number): Promise<Buffer> {
  const resized = await sharp(markPng).ensureAlpha().resize({ width: Math.max(16, Math.round(width)) }).png().toBuffer()
  const alpha = Math.min(1, Math.max(0.05, opacity / 100))
  return sharp(resized).ensureAlpha().linear([1, 1, 1, alpha], [0, 0, 0, 0]).png().toBuffer()
}

/** Overlays for `mark` at each top-left corner; parts outside the image are cut off (sharp needs them inside). */
async function placeMarks(mark: Buffer, mw: number, mh: number, w: number, h: number, at: { x: number; y: number }[]): Promise<sharp.OverlayOptions[]> {
  const out: sharp.OverlayOptions[] = []
  for (const p of at) {
    const left = Math.round(p.x), top = Math.round(p.y)
    const l = Math.max(0, left), t = Math.max(0, top)
    const r = Math.min(w, left + mw), b = Math.min(h, top + mh)
    if (r - l < 2 || b - t < 2) continue
    const input = (l === left && t === top && r - l === mw && b - t === mh)
      ? mark
      : await sharp(mark).extract({ left: l - left, top: t - top, width: r - l, height: b - t }).png().toBuffer()
    out.push({ input, left: l, top: t })
  }
  return out
}

export async function loadWatermark(url: string): Promise<Buffer> {
  return readR2(url)
}

/** Builds the watermarked preview for one photo and returns its public URL. */
export async function createWatermarkedCopy(
  originalUrl: string,
  galleryId: string,
  markPng: Buffer,
  settings: WatermarkSettings,
): Promise<string> {
  const original = await readR2(originalUrl)
  const out = await burnWatermark(original, markPng, settings)
  const key = `galleries/${galleryId}/preview/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
  await r2.send(new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, Body: out, ContentType: 'image/jpeg' }))
  return getR2PublicUrl(key)
}

/** Shrinks a photo to preview size and burns the watermark in (JPEG out). */
export async function burnWatermark(original: Buffer, markPng: Buffer, settings: WatermarkSettings): Promise<Buffer> {
  const base = sharp(original, { failOn: 'none' }).rotate().resize({
    width: PREVIEW_EDGE, height: PREVIEW_EDGE, fit: 'inside', withoutEnlargement: true,
  })
  const { data: baseBuf, info } = await base.jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true })

  const scale = Math.min(100, Math.max(10, settings.scale)) / 100
  let composite: sharp.OverlayOptions[]
  if (settings.position === 'tile') {
    const mark = await prepareMark(markPng, info.width * Math.min(scale, 0.45), settings.opacity)
    const m = await sharp(mark).metadata()
    composite = await placeMarks(mark, m.width ?? 0, m.height ?? 0, info.width, info.height,
      tileWatermarkOrigins(info.width, info.height, m.width ?? 0, m.height ?? 0))
  } else if (settings.position === 'dense') {
    // Many diagonal copies close together, so no area of the photo is left
    // clean enough to crop or retouch away.
    const mark = await prepareMark(markPng, info.width * Math.min(scale, 0.45), settings.opacity)
    const mm = await sharp(mark).metadata()
    const rotated = await sharp(mark)
      .rotate(DENSE_WATERMARK_ANGLE, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png().toBuffer()
    const rm = await sharp(rotated).metadata()
    const rw = rm.width ?? 0, rh = rm.height ?? 0
    composite = await placeMarks(rotated, rw, rh, info.width, info.height,
      denseWatermarkCenters(info.width, info.height, mm.width ?? 0, mm.height ?? 0)
        .map(c => ({ x: c.x - rw / 2, y: c.y - rh / 2 })))
  } else if (settings.position === 'bottom-right') {
    const mark = await prepareMark(markPng, info.width * Math.min(scale, 0.6), settings.opacity)
    const meta = await sharp(mark).metadata()
    const margin = Math.round(info.width * 0.03)
    composite = [{
      input: mark,
      left: Math.max(0, info.width - (meta.width ?? 0) - margin),
      top: Math.max(0, info.height - (meta.height ?? 0) - margin),
    }]
  } else {
    const mark = await prepareMark(markPng, Math.min(info.width * scale, info.width * 0.95), settings.opacity)
    composite = [{ input: mark, gravity: 'center' }]
  }

  return sharp(baseBuf).composite(composite).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
}
