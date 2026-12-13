import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServiceClient } from '@/lib/supabase/service'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { galleryAccessCookieName, verifyGalleryAccess } from '@/lib/galleryAccess'
import { isLocked, salePaymentReference, saleQuote } from '@/lib/gallerySales'
import { freePhotosRemaining, freePhotosUsed } from '@/lib/gallerySalesServer'
import { sendOrderPlacedEmails, sendFreeSelectionEmails } from '@/lib/gallerySaleEmails'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// POST /api/galleries/[galleryId]/sale/order
// Body: { name, email, photoIds: string[], all?: boolean, path?: string }
// A visitor orders watermarked photos. The price is computed here, never
// taken from the browser. Payment is by bank transfer; the photographer
// unlocks the photos once the money arrives. Photos the gallery includes for
// free (sale_free_count) are unlocked at once.
export async function POST(req: NextRequest, { params }: { params: Promise<{ galleryId: string }> }) {
  const { galleryId } = await params
  if (!UUID_RE.test(galleryId)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const { allowed } = checkRateLimit(`gallery-order:${getClientIp(req)}`, { limit: 5, windowMs: 10 * 60 * 1000 })
  if (!allowed) return NextResponse.json({ error: 'Zu viele Bestellungen – bitte später erneut versuchen.' }, { status: 429 })

  const body = await req.json().catch(() => null) as Record<string, unknown> | null
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 200) : ''
  const wantAll = body?.all === true
  const requested = Array.isArray(body?.photoIds) ? (body!.photoIds as unknown[]).filter((x): x is string => typeof x === 'string' && UUID_RE.test(x)) : []
  const path = typeof body?.path === 'string' && /^\/(gallery|client)\/[\w\-/%.]+$/.test(body.path) ? body.path : null
  if (!name || !EMAIL_RE.test(email)) return NextResponse.json({ error: 'Bitte Name und gültige E-Mail angeben.' }, { status: 400 })
  if (!wantAll && requested.length === 0) return NextResponse.json({ error: 'Keine Fotos ausgewählt.' }, { status: 400 })

  const supabase = createServiceClient()
  const { data: gallery } = await supabase
    .from('galleries')
    .select('id, title, photographer_id, password, guest_password, expires_at, status, sale_price_cents, sale_bundle_price_cents, sale_free_count')
    .eq('id', galleryId)
    .maybeSingle()
  if (!gallery) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (gallery.expires_at && new Date(gallery.expires_at) < new Date()) return NextResponse.json({ error: 'Galerie abgelaufen.' }, { status: 410 })

  // Password-protected gallery: the visitor must have unlocked it.
  if (gallery.password || gallery.guest_password) {
    const store = await cookies()
    const level = verifyGalleryAccess(gallery.id, store.get(galleryAccessCookieName(gallery.id))?.value, {
      password: gallery.password ?? null, guest_password: gallery.guest_password ?? null,
    })
    if (!level && !(path && path.startsWith('/client/'))) return NextResponse.json({ error: 'Kein Zugriff.' }, { status: 403 })
  }

  const locked: { id: string }[] = []
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase
      .from('photos')
      .select('id, for_sale, sale_unlocked, watermarked_url, is_private')
      .eq('gallery_id', galleryId)
      .eq('for_sale', true)
      .range(from, from + 999)
    if (!data?.length) break
    for (const p of data) if (isLocked(p) && p.watermarked_url) locked.push({ id: p.id })
    if (data.length < 1000) break
  }
  if (locked.length === 0) return NextResponse.json({ error: 'Keine Fotos zum Kauf verfügbar.' }, { status: 400 })

  const lockedIds = new Set(locked.map(p => p.id))
  // Cart order matters: the first photos use up the free quota
  const picked = [...new Set(requested)].filter(id => lockedIds.has(id))
  let photoIds = wantAll ? [...picked, ...[...lockedIds].filter(id => !picked.includes(id))] : picked
  if (photoIds.length === 0) return NextResponse.json({ error: 'Diese Fotos sind nicht mehr verfügbar.' }, { status: 400 })

  const freeRemaining = await freePhotosRemaining(supabase, galleryId, gallery.sale_free_count)
  const quote = saleQuote(photoIds.length, lockedIds.size, freeRemaining, gallery.sale_price_cents, gallery.sale_bundle_price_cents)
  // The first photos of the cart (in the client's order) come from the free quota
  const freeIds = photoIds.slice(0, quote.freeCount)
  if (quote.isBundle) photoIds = [...freeIds, ...[...lockedIds].filter(id => !freeIds.includes(id))]
  if (quote.paidCount > 0 && quote.totalCents <= 0) return NextResponse.json({ error: 'Für weitere Fotos ist noch kein Preis hinterlegt.' }, { status: 400 })

  const { data: photographer } = await supabase
    .from('photographers')
    .select('studio_name, full_name, email, bank_account_holder, bank_name, bank_iban, bank_bic')
    .eq('id', gallery.photographer_id)
    .single()
  if (!photographer) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (quote.totalCents > 0 && !photographer.bank_iban) return NextResponse.json({ error: 'Der Fotograf hat noch keine Bankverbindung hinterlegt.' }, { status: 400 })

  const orderId = crypto.randomUUID()
  const reference = salePaymentReference(orderId)
  const onlyFree = quote.totalCents === 0
  const now = new Date().toISOString()
  const { error } = await supabase.from('gallery_orders').insert({
    id: orderId,
    photographer_id: gallery.photographer_id,
    gallery_id: gallery.id,
    photo_ids: photoIds,
    free_photo_ids: freeIds,
    is_bundle: quote.isBundle,
    client_name: name,
    client_email: email,
    total_cents: quote.totalCents,
    payment_reference: reference,
    ...(onlyFree ? { status: 'paid', paid_at: now } : {}),
  })
  if (error) {
    console.error('[sale/order] insert failed', error)
    return NextResponse.json({ error: 'Bestellung konnte nicht gespeichert werden.' }, { status: 500 })
  }

  // Two visitors claiming the last free photos at the same moment: whoever
  // went over the quota loses the free part.
  if (freeIds.length > 0 && (await freePhotosUsed(supabase, galleryId)) > (gallery.sale_free_count ?? 0)) {
    await supabase.from('gallery_orders').delete().eq('id', orderId)
    return NextResponse.json({ error: 'Die inklusiven Fotos wurden gerade schon ausgewählt. Bitte Seite neu laden.' }, { status: 409 })
  }

  if (freeIds.length > 0) {
    const { error: unlockErr } = await supabase.from('photos').update({ sale_unlocked: true }).eq('gallery_id', galleryId).in('id', freeIds)
    if (unlockErr) console.error('[sale/order] unlock free failed', unlockErr)
  }

  const bank = {
    holder: photographer.bank_account_holder || photographer.studio_name || photographer.full_name || null,
    bankName: photographer.bank_name,
    iban: photographer.bank_iban, bic: photographer.bank_bic,
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://fotonizer.com'
  const common = {
    studio: photographer.studio_name || photographer.full_name || 'Dein Fotograf',
    photographerEmail: photographer.email,
    clientName: name,
    clientEmail: email,
    galleryTitle: gallery.title || 'Galerie',
    galleryUrl: path ? `${appUrl}${path}` : appUrl,
    galleryId: gallery.id,
  }
  if (onlyFree) {
    await sendFreeSelectionEmails({ ...common, freeCount: freeIds.length })
  } else {
    await sendOrderPlacedEmails({
      ...common,
      photoCount: quote.paidCount,
      freeCount: freeIds.length,
      isBundle: quote.isBundle,
      totalCents: quote.totalCents,
      reference,
      bank,
      orderId,
    })
  }

  return NextResponse.json({
    orderId, reference, totalCents: quote.totalCents, isBundle: quote.isBundle,
    photoCount: quote.paidCount, freeCount: freeIds.length, freeIds,
    bank: onlyFree ? null : bank,
  }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
}
