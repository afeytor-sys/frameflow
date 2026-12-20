import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sendOrderPaidEmail } from '@/lib/gallerySaleEmails'
import { createSaleInvoice } from '@/lib/saleInvoice'

// POST /api/galleries/[galleryId]/sale/orders/[orderId]   Body: { action: 'paid' | 'cancel', galleryUrl?: string }
// The photographer confirms the bank transfer (unlocks the photos and emails
// the client) or cancels the order.
export async function POST(req: NextRequest, { params }: { params: Promise<{ galleryId: string; orderId: string }> }) {
  const { galleryId, orderId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null) as { action?: string; galleryUrl?: string } | null
  const action = body?.action
  if (action !== 'paid' && action !== 'cancel') return NextResponse.json({ error: 'Ungültige Aktion' }, { status: 400 })

  const admin = createServiceClient()
  const { data: order } = await admin
    .from('gallery_orders')
    .select('id, gallery_id, photographer_id, photo_ids, free_photo_ids, is_bundle, status, client_name, client_email, total_cents, payment_reference')
    .eq('id', orderId)
    .eq('gallery_id', galleryId)
    .maybeSingle()
  if (!order || order.photographer_id !== user.id) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })

  if (action === 'cancel') {
    if (order.status === 'paid') return NextResponse.json({ error: 'Bezahlte Bestellungen können nicht storniert werden.' }, { status: 400 })
    await admin.from('gallery_orders').update({ status: 'cancelled' }).eq('id', order.id)
    return NextResponse.json({ status: 'cancelled' })
  }

  if (order.status === 'paid') return NextResponse.json({ status: 'paid', unlocked: order.photo_ids })

  const { error: photoErr } = await admin
    .from('photos')
    .update({ sale_unlocked: true })
    .eq('gallery_id', galleryId)
    .in('id', order.photo_ids)
  if (photoErr) return NextResponse.json({ error: photoErr.message }, { status: 500 })

  const paidAt = new Date().toISOString()
  await admin.from('gallery_orders').update({ status: 'paid', paid_at: paidAt }).eq('id', order.id)

  // Rechnung for the sale (saved as paid, never sent). A failure here must not
  // undo the unlock: the photographer can still write the invoice by hand.
  let invoiceId: string | null = null
  try {
    invoiceId = await createSaleInvoice(admin, { ...order, paid_at: paidAt })
  } catch (err) {
    console.error('[sale] invoice creation failed', err)
  }

  const [{ data: gallery }, { data: photographer }] = await Promise.all([
    admin.from('galleries').select('title').eq('id', galleryId).single(),
    admin.from('photographers').select('studio_name, full_name, email').eq('id', user.id).single(),
  ])
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://fotonizer.com'
  const galleryUrl = typeof body?.galleryUrl === 'string' && body.galleryUrl.startsWith('http') ? body.galleryUrl : appUrl
  await sendOrderPaidEmail({
    studio: photographer?.studio_name || photographer?.full_name || 'Dein Fotograf',
    photographerEmail: photographer?.email ?? null,
    clientName: order.client_name,
    clientEmail: order.client_email,
    galleryTitle: gallery?.title || 'Galerie',
    galleryUrl,
    photoCount: order.photo_ids.length,
  })

  return NextResponse.json({ status: 'paid', paid_at: paidAt, unlocked: order.photo_ids, invoiceId })
}
