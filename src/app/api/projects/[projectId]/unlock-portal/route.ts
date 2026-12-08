import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import {
  GALLERY_ACCESS_MAX_AGE_S,
  passwordMatches,
  portalAccessCookieName,
  signPortalAccess,
} from '@/lib/galleryAccess'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// POST /api/projects/[projectId]/unlock-portal   Body: { password: string }
// Checks the client portal password on the server and, if it is right, sets
// a signed httpOnly cookie. The portal layout (/client/[token]) reads it.
export async function POST(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params
  if (!UUID_RE.test(projectId)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const { allowed } = checkRateLimit(`portal-unlock:${projectId}:${getClientIp(request)}`, { limit: 10, windowMs: 10 * 60 * 1000 })
  if (!allowed) return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  let password = ''
  try {
    const body = await request.json()
    if (typeof body?.password === 'string') password = body.password.slice(0, 200)
  } catch { /* treated as a wrong password */ }
  if (!password.trim()) return NextResponse.json({ error: 'wrong_password' }, { status: 401 })

  const supabase = createServiceClient()
  const { data: project, error } = await supabase
    .from('projects')
    .select('id, portal_password')
    .eq('id', projectId)
    .maybeSingle()
  if (error) return NextResponse.json({ error: 'server_error' }, { status: 500 })
  if (!project) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const portalPassword = (project as { portal_password?: string | null }).portal_password ?? null
  if (!portalPassword || !passwordMatches(password, portalPassword)) {
    return NextResponse.json({ error: 'wrong_password' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(portalAccessCookieName(project.id), signPortalAccess(project.id, portalPassword), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: GALLERY_ACCESS_MAX_AGE_S,
  })
  res.headers.set('Cache-Control', 'no-store')
  return res
}
