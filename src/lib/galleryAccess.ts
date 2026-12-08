import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Access to a password-protected client gallery.
 *
 * The password check happens on the server only (POST /api/galleries/[id]/unlock).
 * After a correct password the visitor gets an httpOnly cookie, signed with a
 * server secret, that says which level was unlocked:
 *   full  → Kunden-Passwort: all photos, private ones included
 *   guest → Gast-Passwort:   public photos only
 * The cookie also carries a fingerprint of the password it was issued for, so
 * changing a password in the dashboard locks out everyone who used the old one.
 * The password itself is never stored in the cookie.
 */

export type GalleryAccessLevel = 'full' | 'guest'

export interface GalleryPasswords {
  password: string | null
  guest_password: string | null
}

/** How long an unlocked gallery stays open in that browser. */
export const GALLERY_ACCESS_MAX_AGE_S = 30 * 24 * 60 * 60

export function galleryAccessCookieName(galleryId: string): string {
  return `gallery_access_${galleryId}`
}

function secret(): string {
  // A dedicated secret can be set; otherwise derive from the service role key,
  // which is already a server-only secret in every environment.
  const s = process.env.GALLERY_ACCESS_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!s) throw new Error('[galleryAccess] GALLERY_ACCESS_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set')
  return s
}

function hmac(label: string, value: string): Buffer {
  return createHmac('sha256', secret()).update(`${label}\0${value}`).digest()
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Compares two passwords in constant time (both trimmed, as the old check did). */
export function passwordMatches(input: string, stored: string | null): boolean {
  if (!stored || !stored.trim()) return false
  return safeEqual(hmac('pw-compare', input.trim()), hmac('pw-compare', stored.trim()))
}

/** The level a typed password unlocks, or null if it matches neither password. */
export function levelForPassword(input: string, g: GalleryPasswords): GalleryAccessLevel | null {
  // Check both so the time taken doesn't hint at which one exists.
  const full = passwordMatches(input, g.password)
  const guest = passwordMatches(input, g.guest_password)
  if (full) return 'full'
  if (guest) return 'guest'
  return null
}

function passwordFor(level: GalleryAccessLevel, g: GalleryPasswords): string | null {
  return level === 'full' ? g.password : g.guest_password
}

function fingerprint(password: string): string {
  return hmac('pw-fingerprint', password.trim()).subarray(0, 12).toString('base64url')
}

/** Cookie value: `<level>.<expires>.<password fingerprint>.<signature>`. */
export function signGalleryAccess(
  galleryId: string,
  level: GalleryAccessLevel,
  g: GalleryPasswords,
  now = Date.now(),
): string {
  const pw = passwordFor(level, g)
  if (!pw) throw new Error('[galleryAccess] no password for this level')
  const exp = Math.floor(now / 1000) + GALLERY_ACCESS_MAX_AGE_S
  const body = `${level}.${exp}.${fingerprint(pw)}`
  const sig = hmac('access', `${galleryId}.${body}`).toString('base64url')
  return `${body}.${sig}`
}

/**
 * Reads a gallery access cookie. Returns the level only if the signature is
 * valid for this gallery, it hasn't expired and the password it was issued
 * for is still the gallery's current password for that level.
 */
export function verifyGalleryAccess(
  galleryId: string,
  value: string | undefined,
  g: GalleryPasswords,
  now = Date.now(),
): GalleryAccessLevel | null {
  if (!value) return null
  const parts = value.split('.')
  if (parts.length !== 4) return null
  const [level, expStr, fp, sig] = parts
  if (level !== 'full' && level !== 'guest') return null

  const expected = hmac('access', `${galleryId}.${level}.${expStr}.${fp}`)
  let given: Buffer
  try { given = Buffer.from(sig, 'base64url') } catch { return null }
  if (!safeEqual(expected, given)) return null

  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp * 1000 < now) return null

  const pw = passwordFor(level, g)
  if (!pw || !pw.trim()) return null
  if (!safeEqual(Buffer.from(fingerprint(pw)), Buffer.from(fp))) return null

  return level
}

// ── Client portal (portal_password) ─────────────────────────────────────────
// Same signed cookie, one password, scoped to the project.

export function portalAccessCookieName(projectId: string): string {
  return `portal_access_${projectId}`
}

export function signPortalAccess(projectId: string, portalPassword: string, now = Date.now()): string {
  return signGalleryAccess(`portal:${projectId}`, 'full', { password: portalPassword, guest_password: null }, now)
}

export function verifyPortalAccess(projectId: string, value: string | undefined, portalPassword: string | null, now = Date.now()): boolean {
  return verifyGalleryAccess(`portal:${projectId}`, value, { password: portalPassword, guest_password: null }, now) === 'full'
}
