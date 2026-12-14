// Selling extra photos inside a gallery.
//
// A photo with for_sale = true and sale_unlocked = false is "locked": visitors
// get only its watermarked copy. Everything that hands photos to a visitor
// (gallery pages, ZIP, single downloads) must go through these helpers so the
// original URL never leaves the server.

export const SALE_PHOTO_COLUMNS = 'for_sale, sale_unlocked, watermarked_url'

export type SaleFields = {
  for_sale?: boolean | null
  sale_unlocked?: boolean | null
  watermarked_url?: string | null
}

export function isLocked(p: SaleFields): boolean {
  return !!p.for_sale && !p.sale_unlocked
}

/**
 * Prepare photos for a visitor: locked photos get the watermarked copy in
 * place of the original and `locked: true`; locked photos without a
 * watermarked copy yet are left out. The sale columns are stripped.
 */
export function maskSalePhotos<T extends SaleFields & { storage_url: string; thumbnail_url: string | null }>(
  photos: T[],
): (Omit<T, 'watermarked_url' | 'for_sale' | 'sale_unlocked'> & { locked: boolean })[] {
  const out: (Omit<T, 'watermarked_url' | 'for_sale' | 'sale_unlocked'> & { locked: boolean })[] = []
  for (const p of photos) {
    const { watermarked_url, for_sale, sale_unlocked, ...rest } = p
    if (isLocked({ for_sale, sale_unlocked })) {
      if (!watermarked_url) continue
      out.push({ ...rest, storage_url: watermarked_url, thumbnail_url: watermarked_url, locked: true })
    } else {
      out.push({ ...rest, locked: false })
    }
  }
  return out
}

export function salePaymentReference(orderId: string) {
  return `FOTO-${orderId.slice(0, 8).toUpperCase()}`
}

/**
 * Price for a set of locked photos. When a bundle price exists and the
 * single-photo total reaches it, the bundle wins and covers all locked photos.
 */
export function salePrice(
  count: number,
  totalLocked: number,
  pricePerPhotoCents: number | null,
  bundlePriceCents: number | null,
): { totalCents: number; isBundle: boolean } {
  const single = (pricePerPhotoCents ?? 0) * count
  if (bundlePriceCents != null && bundlePriceCents > 0 && count > 0 && single >= bundlePriceCents) {
    return { totalCents: bundlePriceCents, isBundle: true }
  }
  return { totalCents: single, isBundle: false }
}

/**
 * Price for a cart when the gallery includes some photos for free. The first
 * `freeRemaining` photos cost nothing; the rest are priced with salePrice.
 * With the bundle the client gets every locked photo (the free ones are still
 * unlocked right away).
 */
export function saleQuote(
  count: number,
  totalLocked: number,
  freeRemaining: number,
  pricePerPhotoCents: number | null,
  bundlePriceCents: number | null,
): { freeCount: number; paidCount: number; totalCents: number; isBundle: boolean } {
  const freeCount = Math.min(count, Math.max(0, freeRemaining))
  const paidCount = count - freeCount
  if (paidCount === 0) return { freeCount, paidCount: 0, totalCents: 0, isBundle: false }
  const paidLocked = Math.max(0, totalLocked - freeCount)
  const p = salePrice(paidCount, paidLocked, pricePerPhotoCents, bundlePriceCents)
  return { freeCount, paidCount: p.isBundle ? paidLocked : paidCount, totalCents: p.totalCents, isBundle: p.isBundle }
}

export function formatEuro(cents: number) {
  return (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
}

export const WATERMARK_POSITIONS = ['center', 'tile', 'dense', 'bottom-right'] as const
export type WatermarkPosition = typeof WATERMARK_POSITIONS[number]

/** Space around each mark in the "tile" pattern, as a share of the mark's width / height. */
export const TILE_WATERMARK_PAD = { x: 0.12, y: 0.75 }

/** Top-left corners of the marks in the "tile" pattern (straight rows and columns). */
export function tileWatermarkOrigins(w: number, h: number, markW: number, markH: number): { x: number; y: number }[] {
  const padX = markW * TILE_WATERMARK_PAD.x, padY = markH * TILE_WATERMARK_PAD.y
  const stepX = markW + 2 * padX, stepY = markH + 2 * padY
  if (stepX <= 0 || stepY <= 0) return []
  const out: { x: number; y: number }[] = []
  for (let y = padY; y < h; y += stepY) for (let x = padX; x < w; x += stepX) out.push({ x, y })
  return out
}

/** Angle of the "dense" watermark pattern, in degrees. */
export const DENSE_WATERMARK_ANGLE = -30

/**
 * Centres of the marks in the "dense" pattern: diagonal rows, every other
 * row shifted by half a step, little space between copies. Shared by the
 * server (burns it in) and the dashboard preview so both look the same.
 * w/h: image size; markW/markH: one mark before rotation (same units).
 */
export function denseWatermarkCenters(w: number, h: number, markW: number, markH: number): { x: number; y: number }[] {
  const stepX = markW * 1.12
  const stepY = markH * 2.4
  if (stepX <= 0 || stepY <= 0) return []
  const rad = DENSE_WATERMARK_ANGLE * Math.PI / 180
  const cos = Math.cos(rad), sin = Math.sin(rad)
  const reach = Math.hypot(w, h) / 2 + Math.hypot(markW, markH)
  const out: { x: number; y: number }[] = []
  const rows = Math.ceil(reach / stepY), cols = Math.ceil(reach / stepX) + 1
  for (let j = -rows; j <= rows; j++) {
    for (let i = -cols; i <= cols; i++) {
      const u = i * stepX + (j % 2 !== 0 ? stepX / 2 : 0)
      const v = j * stepY
      const x = w / 2 + u * cos - v * sin
      const y = h / 2 + u * sin + v * cos
      if (x < -markW || x > w + markW || y < -markW || y > h + markW) continue
      out.push({ x, y })
    }
  }
  return out
}

/** The URL a visitor may see for a photo row (watermarked copy while locked). */
export function visibleUrl(p: (SaleFields & { storage_url: string | null }) | null | undefined): string | null {
  if (!p) return null
  if (isLocked(p)) return p.watermarked_url ?? null
  return p.storage_url ?? null
}

/**
 * EPC QR ("GiroCode") payload for a SEPA transfer. Banking apps read it and
 * fill in recipient, IBAN, amount and Verwendungszweck.
 */
export function epcPayload(o: { name: string; iban: string; bic?: string | null; amountCents: number; reference: string }) {
  return [
    'BCD', '002', '1', 'SCT',
    (o.bic ?? '').replace(/\s/g, ''),
    o.name.slice(0, 70),
    o.iban.replace(/\s/g, '').toUpperCase(),
    `EUR${(o.amountCents / 100).toFixed(2)}`,
    '', '',
    o.reference.slice(0, 140),
  ].join('\n')
}
