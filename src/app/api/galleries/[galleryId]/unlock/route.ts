import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import {
  GALLERY_ACCESS_MAX_AGE_S,
  galleryAccessCookieName,
  levelForPassword,
  signGalleryAccess,
} from '@/lib/galleryAccess'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// POST /api/galleries/[galleryId]/unlock   Body: { password: string }
// Checks the password on the server and, if it is right, sets a signed
// httpOnly cookie recording the access level. The gallery page reads it.
export async function POST(request: NextRequest, { params }: { params: Promise<{ galleryId: string }> }) {
  const { galleryId } = await params
  if (!UUID_RE.test(galleryId)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  // Slow down guessing: 10 tries per gallery per IP every 10 minutes.
  const { allowed } = checkRateLimit(`gallery-unlock:${galleryId}:${getClientIp(request)}`, { limit: 10, windowMs: 10 * 60 * 1000 })
  if (!allowed) return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  let password = ''
  try {
    const body = await request.json()
    if (typeof body?.password === 'string') password = body.password.slice(0, 200)
  } catch { /* empty or invalid body → treated as a wrong password */ }
  if (!password.trim()) return NextResponse.json({ error: 'wrong_password' }, { status: 401 })

  const supabase = createServiceClient()
  const { data: gallery, error } = await supabase
    .from('galleries')
    .select('id, password, guest_password, expires_at')
    .eq('id', galleryId)
    .maybeSingle()
  if (error) return NextResponse.json({ error: 'server_error' }, { status: 500 })
  if (!gallery) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (gallery.expires_at && new Date(gallery.expires_at) < new Date()) {
    return NextResponse.json({ error: 'expired' }, { status: 410 })
  }

  const passwords = { password: gallery.password ?? null, guest_password: gallery.guest_password ?? null }
  const level = levelForPassword(password, passwords)
  if (!level) return NextResponse.json({ error: 'wrong_password' }, { status: 401 })

  const res = NextResponse.json({ ok: true, level })
  res.cookies.set(galleryAccessCookieName(gallery.id), signGalleryAccess(gallery.id, level, passwords), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: GALLERY_ACCESS_MAX_AGE_S,
  })
  res.headers.set('Cache-Control', 'no-store')
  return res
}
