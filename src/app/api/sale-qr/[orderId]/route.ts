import { NextRequest, NextResponse } from 'next/server'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QRCodeSVG } from 'qrcode.react'
import sharp from 'sharp'
import { createServiceClient } from '@/lib/supabase/service'
import { epcPayload } from '@/lib/gallerySales'

export const runtime = 'nodejs'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// GET /api/sale-qr/[orderId] → PNG GiroCode for a pending photo order.
// Used as an image in the order email (emails can't run scripts).
export async function GET(_req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  if (!UUID_RE.test(orderId)) return new NextResponse('Not found', { status: 404 })

  const supabase = createServiceClient()
  const { data: order } = await supabase
    .from('gallery_orders')
    .select('photographer_id, total_cents, payment_reference, status')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.status !== 'pending') return new NextResponse('Not found', { status: 404 })

  const { data: ph } = await supabase
    .from('photographers')
    .select('bank_account_holder, studio_name, full_name, bank_iban, bank_bic')
    .eq('id', order.photographer_id)
    .single()
  if (!ph?.bank_iban) return new NextResponse('Not found', { status: 404 })

  const payload = epcPayload({
    name: ph.bank_account_holder || ph.studio_name || ph.full_name || '',
    iban: ph.bank_iban, bic: ph.bank_bic, amountCents: order.total_cents, reference: order.payment_reference,
  })
  const svg = renderToStaticMarkup(createElement(QRCodeSVG, { value: payload, size: 480, level: 'M', marginSize: 2 }))
  const png = await sharp(Buffer.from(svg)).png().toBuffer()
  return new NextResponse(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' },
  })
}
