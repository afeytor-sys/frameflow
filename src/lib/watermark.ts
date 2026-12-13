// Server-only: burns the photographer's watermark into a preview copy of a
// photo and stores it in R2. The copy is capped at PREVIEW_EDGE pixels, so
// even a cropped screenshot is not print quality.
import sharp from 'sharp'
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { r2, R2_BUCKET, getR2PublicUrl, extractR2Key } from '@/lib/r2'
import type { WatermarkPosition } from '@/lib/gallerySales'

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
  const base = sharp(original, { failOn: 'none' }).rotate().resize({
    width: PREVIEW_EDGE, height: PREVIEW_EDGE, fit: 'inside', withoutEnlargement: true,
  })
  const { data: baseBuf, info } = await base.jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true })

  const scale = Math.min(100, Math.max(10, settings.scale)) / 100
  let composite: sharp.OverlayOptions[]
  if (settings.position === 'tile') {
    const mark = await prepareMark(markPng, info.width * Math.min(scale, 0.45), settings.opacity)
    // Transparent margin around each tile so the repeats don't touch
    const m = await sharp(mark).metadata()
    const padX = Math.round((m.width ?? 0) * 0.35)
    const padY = Math.round((m.height ?? 0) * 1.6)
    const spaced = await sharp(mark)
      .extend({ top: padY, bottom: padY, left: padX, right: padX, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png().toBuffer()
    composite = [{ input: spaced, tile: true, gravity: 'northwest' }]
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

  const out = await sharp(baseBuf).composite(composite).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
  const key = `galleries/${galleryId}/preview/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
  await r2.send(new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, Body: out, ContentType: 'image/jpeg' }))
  return getR2PublicUrl(key)
}
