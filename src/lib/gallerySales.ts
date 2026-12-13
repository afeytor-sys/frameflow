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
 * Price for a set of locked photos. When a bundle price exists and buying all
 * locked photos (or the single-photo total reaches the bundle price), the
 * bundle wins.
 */
export function salePrice(
  count: number,
  totalLocked: number,
  pricePerPhotoCents: number | null,
  bundlePriceCents: number | null,
): { totalCents: number; isBundle: boolean } {
  const single = (pricePerPhotoCents ?? 0) * count
  if (bundlePriceCents != null && bundlePriceCents > 0 && count > 0 && (count >= totalLocked || single >= bundlePriceCents)) {
    return { totalCents: bundlePriceCents, isBundle: true }
  }
  return { totalCents: single, isBundle: false }
}

export function formatEuro(cents: number) {
  return (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
}

export const WATERMARK_POSITIONS = ['center', 'tile', 'bottom-right'] as const
export type WatermarkPosition = typeof WATERMARK_POSITIONS[number]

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
