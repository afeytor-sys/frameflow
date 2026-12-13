import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import { r2, R2_BUCKET, getR2PublicUrl } from '@/lib/r2'
import { createClient } from '@/lib/supabase/server'
import { WATERMARK_POSITIONS, type WatermarkPosition } from '@/lib/gallerySales'

export const runtime = 'nodejs'

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = Number(n)
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback
}

// POST /api/watermark  (multipart: file?, position, opacity, scale)
// Saves the photographer's watermark. The file is a PNG: an uploaded logo or
// text the dashboard rendered to a PNG in the browser.
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const form = await req.formData()
  const position = String(form.get('position') || 'center') as WatermarkPosition
  if (!WATERMARK_POSITIONS.includes(position)) return NextResponse.json({ error: 'Ungültige Position' }, { status: 400 })
  const patch: Record<string, unknown> = {
    watermark_position: position,
    watermark_opacity: clamp(form.get('opacity'), 5, 100, 40),
    watermark_scale: clamp(form.get('scale'), 10, 100, 40),
  }

  const file = form.get('file')
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Datei zu groß (max. 5 MB)' }, { status: 400 })
    let png: Buffer
    try {
      png = await sharp(Buffer.from(await file.arrayBuffer()))
        .ensureAlpha()
        .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
        .png()
        .toBuffer()
    } catch {
      return NextResponse.json({ error: 'Bild konnte nicht gelesen werden (PNG oder JPG)' }, { status: 400 })
    }
    const key = `watermarks/${user.id}/${Date.now()}.png`
    await r2.send(new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, Body: png, ContentType: 'image/png' }))
    patch.watermark_url = getR2PublicUrl(key)
  }

  const { data, error } = await supabase
    .from('photographers')
    .update(patch)
    .eq('id', user.id)
    .select('watermark_url, watermark_position, watermark_opacity, watermark_scale')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
