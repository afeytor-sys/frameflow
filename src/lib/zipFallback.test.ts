import { describe, expect, it } from 'vitest'
import { RESCUE_WINDOW_MS, ZIP_SERVER_FAILED, willBeRescued } from './zipFallback'

const now = Date.parse('2026-12-20T12:00:00Z')
const job = (over = {}) => ({
  status: 'failed',
  error: `${ZIP_SERVER_FAILED} (DLQ) — see gallery_download_parts`,
  created_at: '2026-12-20T11:00:00Z',
  ...over,
})

describe('willBeRescued', () => {
  it('rescues a recent ZIP server failure', () => expect(willBeRescued(job(), now)).toBe(true))
  it('leaves old failures alone', () =>
    expect(willBeRescued(job({ created_at: new Date(now - RESCUE_WINDOW_MS - 1).toISOString() }), now)).toBe(false))
  it('does not retry a failure of the fallback itself', () =>
    expect(willBeRescued(job({ error: 'No photos found for this gallery' }), now)).toBe(false))
  it('ignores jobs that are not failed', () => expect(willBeRescued(job({ status: 'ready' }), now)).toBe(false))
})
