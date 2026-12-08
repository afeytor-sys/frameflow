import { beforeAll, describe, expect, it } from 'vitest'
import { levelForPassword, passwordMatches, signGalleryAccess, verifyGalleryAccess } from './galleryAccess'

const G = '11111111-2222-3333-4444-555555555555'
const OTHER = '99999999-2222-3333-4444-555555555555'
const both = { password: 'kunde-123', guest_password: 'gast-456' }

beforeAll(() => {
  process.env.GALLERY_ACCESS_SECRET = 'test-secret'
})

describe('passwordMatches / levelForPassword', () => {
  it('matches trimmed passwords and rejects others', () => {
    expect(passwordMatches(' kunde-123 ', 'kunde-123')).toBe(true)
    expect(passwordMatches('kunde-12', 'kunde-123')).toBe(false)
    expect(passwordMatches('', '')).toBe(false)
    expect(passwordMatches('x', null)).toBe(false)
  })

  it('maps Kunden-Passwort to full and Gast-Passwort to guest', () => {
    expect(levelForPassword('kunde-123', both)).toBe('full')
    expect(levelForPassword('gast-456', both)).toBe('guest')
    expect(levelForPassword('nope', both)).toBe(null)
    expect(levelForPassword('gast-456', { password: null, guest_password: 'gast-456' })).toBe('guest')
    expect(levelForPassword('kunde-123', { password: 'kunde-123', guest_password: null })).toBe('full')
  })
})

describe('signGalleryAccess / verifyGalleryAccess', () => {
  it('round-trips both levels and does not contain the password', () => {
    const full = signGalleryAccess(G, 'full', both)
    const guest = signGalleryAccess(G, 'guest', both)
    expect(full).not.toContain('kunde-123')
    expect(verifyGalleryAccess(G, full, both)).toBe('full')
    expect(verifyGalleryAccess(G, guest, both)).toBe('guest')
  })

  it('rejects a cookie for another gallery, a tampered level and garbage', () => {
    const guest = signGalleryAccess(G, 'guest', both)
    expect(verifyGalleryAccess(OTHER, guest, both)).toBe(null)
    expect(verifyGalleryAccess(G, guest.replace(/^guest/, 'full'), both)).toBe(null)
    expect(verifyGalleryAccess(G, 'full.9999999999.x.y', both)).toBe(null)
    expect(verifyGalleryAccess(G, undefined, both)).toBe(null)
  })

  it('stops working when the password changes or is removed', () => {
    const full = signGalleryAccess(G, 'full', both)
    expect(verifyGalleryAccess(G, full, { ...both, password: 'neu' })).toBe(null)
    expect(verifyGalleryAccess(G, full, { ...both, password: null })).toBe(null)
  })

  it('expires', () => {
    const old = signGalleryAccess(G, 'full', both, Date.now() - 31 * 24 * 60 * 60 * 1000)
    expect(verifyGalleryAccess(G, old, both)).toBe(null)
  })
})

describe('portal access', () => {
  it('round-trips and is not valid as a gallery cookie', async () => {
    const { signPortalAccess, verifyPortalAccess } = await import('./galleryAccess')
    const v = signPortalAccess(G, 'portal-pw')
    expect(verifyPortalAccess(G, v, 'portal-pw')).toBe(true)
    expect(verifyPortalAccess(G, v, 'other')).toBe(false)
    expect(verifyPortalAccess(OTHER, v, 'portal-pw')).toBe(false)
    expect(verifyGalleryAccess(G, v, { password: 'portal-pw', guest_password: null })).toBe(null)
  })
})
