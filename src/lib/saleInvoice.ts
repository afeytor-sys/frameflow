/**
 * Creates the Rechnung for a paid photo sale (gallery_orders row).
 *
 * The client already paid the order total by bank transfer, so the invoice
 * is saved as "paid" and its total is exactly what was paid: with MwSt the
 * paid amount is the gross total and the tax is taken out of it. It is never
 * sent automatically.
 *
 * Idempotent: the order's payment reference (FOTO-…) is the invoice's
 * Verwendungszweck, and an existing invoice with that reference is reused.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export interface SaleOrderForInvoice {
  id: string
  photographer_id: string
  gallery_id: string
  photo_ids: string[]
  free_photo_ids: string[] | null
  is_bundle: boolean
  client_name: string
  client_email: string
  total_cents: number
  payment_reference: string
  paid_at: string | null
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`
}

/** Returns the invoice id, or null when the order needs no invoice (free photos only). */
export async function createSaleInvoice(admin: SupabaseClient, order: SaleOrderForInvoice): Promise<string | null> {
  if (order.total_cents <= 0) return null

  const { data: existing } = await admin
    .from('invoices')
    .select('id')
    .eq('photographer_id', order.photographer_id)
    .eq('verwendungszweck', order.payment_reference)
    .maybeSingle()
  if (existing) return existing.id as string

  const [{ data: photographer }, { data: gallery }] = await Promise.all([
    admin
      .from('photographers')
      .select('id, full_name, studio_name, company_name, email, phone, website, tax_number, tax_status, address_street, address_zip, address_city, address_country, bank_account_holder, bank_name, bank_iban, bank_bic')
      .eq('id', order.photographer_id)
      .single(),
    admin.from('galleries').select('title, project_id').eq('id', order.gallery_id).single(),
  ])
  if (!photographer) throw new Error('Photographer not found')
  const galleryTitle = gallery?.title || 'Galerie'
  const projectId: string | null = gallery?.project_id ?? null

  // Client: the gallery's project client, else an existing client with the
  // order's email, else just the name and email the buyer entered.
  type ClientRow = { full_name: string | null; company_name: string | null; email: string | null; address: string | null }
  let client: ClientRow | null = null
  if (projectId) {
    const { data: project } = await admin.from('projects').select('client_id').eq('id', projectId).maybeSingle()
    if (project?.client_id) {
      const { data } = await admin.from('clients').select('full_name, company_name, email, address').eq('id', project.client_id).maybeSingle()
      client = data as ClientRow | null
    }
  }
  if (!client) {
    const { data } = await admin
      .from('clients')
      .select('full_name, company_name, email, address')
      .eq('photographer_id', order.photographer_id)
      .ilike('email', order.client_email.trim())
      .limit(1)
    client = (data?.[0] as ClientRow | undefined) ?? null
  }
  const clientSnapshot = {
    full_name: client?.full_name || order.client_name,
    company_name: client?.company_name ?? null,
    email: client?.email || order.client_email,
    address_street: client?.address ?? null,
    address_zip: null,
    address_city: null,
    address_country: null,
  }

  // The paid amount is the gross total.
  const taxStatus: string = photographer.tax_status || 'kleinunternehmer'
  const taxRate = taxStatus === 'vat_19' ? 19 : taxStatus === 'vat_7' ? 7 : 0
  const amount = order.total_cents
  const subtotal = taxRate > 0 ? Math.round(amount / (1 + taxRate / 100)) : amount
  const taxAmount = amount - subtotal

  const freeCount = order.free_photo_ids?.length ?? 0
  const paidCount = order.photo_ids.length - freeCount
  const photos = (n: number) => `${n} ${n === 1 ? 'Foto' : 'Fotos'}`
  const what = `aus der Galerie „${galleryTitle}“, digital in voller Auflösung ohne Wasserzeichen`
  type Item = { description: string; quantity: number; unit_price: number; total: number }
  const items: Item[] = []
  if (order.is_bundle) {
    items.push({ description: `Alle weiteren Fotos (${photos(paidCount)}) ${what}`, quantity: 1, unit_price: subtotal, total: subtotal })
  } else if (paidCount > 0 && subtotal % paidCount === 0) {
    items.push({ description: `Foto ${what}`, quantity: paidCount, unit_price: subtotal / paidCount, total: subtotal })
  } else {
    items.push({ description: `${photos(paidCount)} ${what}`, quantity: 1, unit_price: subtotal, total: subtotal })
  }
  if (freeCount > 0) {
    items.push({ description: `Inklusive Fotos aus der Galerie „${galleryTitle}“`, quantity: freeCount, unit_price: 0, total: 0 })
  }

  const { data: number, error: numErr } = await admin.rpc('generate_next_invoice_number', { p_photographer_id: order.photographer_id })
  if (numErr || !number) throw new Error('Could not generate invoice number')

  const paidOn = fmtDate(order.paid_at || new Date().toISOString())
  const { data: invoice, error: invErr } = await admin
    .from('invoices')
    .insert({
      project_id: projectId,
      photographer_id: order.photographer_id,
      invoice_number: number as string,
      amount,
      subtotal,
      tax_amount: taxAmount,
      tax_rate: taxRate,
      tax_status: taxStatus,
      currency: 'eur',
      status: 'paid',
      description: `Fotos – ${galleryTitle}`,
      notes: `Bezahlt per Überweisung am ${paidOn}.`,
      verwendungszweck: order.payment_reference,
      photographer_snapshot: {
        studio_name: photographer.studio_name ?? null,
        full_name: photographer.full_name ?? null,
        company_name: photographer.company_name ?? null,
        address_street: photographer.address_street ?? null,
        address_zip: photographer.address_zip ?? null,
        address_city: photographer.address_city ?? null,
        address_country: photographer.address_country ?? null,
        phone: photographer.phone ?? null,
        website: photographer.website ?? null,
        email: photographer.email ?? null,
        tax_number: photographer.tax_number ?? null,
        bank_account_holder: photographer.bank_account_holder ?? null,
        bank_name: photographer.bank_name ?? null,
        bank_iban: photographer.bank_iban ?? null,
        bank_bic: photographer.bank_bic ?? null,
      },
      client_snapshot: clientSnapshot,
    })
    .select('id')
    .single()
  if (invErr || !invoice) throw new Error(invErr?.message || 'Could not create invoice')

  const { error: itemsErr } = await admin
    .from('invoice_items')
    .insert(items.map((it, i) => ({ invoice_id: invoice.id, position: i + 1, ...it })))
  if (itemsErr) console.error('[sale invoice] items insert failed', itemsErr)

  return invoice.id as string
}
