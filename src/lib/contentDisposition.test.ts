import { describe, expect, it } from 'vitest'
import { attachmentDisposition } from './contentDisposition'

describe('attachmentDisposition', () => {
  it('keeps umlauts out of the raw header', () => {
    const h = attachmentDisposition('Valerie Fröhlich Weiß.zip')
    expect(h).toMatch(/^[\x20-\x7e]+$/)
    expect(h).toBe(`attachment; filename="Valerie Frohlich Weiss.zip"; filename*=UTF-8''Valerie%20Fr%C3%B6hlich%20Wei%C3%9F.zip`)
  })
  it('leaves plain names readable', () =>
    expect(attachmentDisposition('Saskia.zip')).toBe(`attachment; filename="Saskia.zip"; filename*=UTF-8''Saskia.zip`))
})
