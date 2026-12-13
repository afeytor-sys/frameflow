// Emails for photo purchases inside a gallery (Überweisung flow).
import { Resend } from 'resend'
import { formatEuro } from '@/lib/gallerySales'

const resend = new Resend(process.env.RESEND_API_KEY)
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://fotonizer.com'

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function shell(studio: string, heading: string, body: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F8F7F4;margin:0;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.08);">
    <div style="background:#1A1A18;padding:20px 32px;">
      <p style="color:#C4A47C;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin:0;">${esc(studio)}</p>
    </div>
    <div style="padding:32px;color:#1A1A18;font-size:15px;line-height:1.6;">
      <h2 style="font-size:20px;margin:0 0 16px;letter-spacing:-0.02em;">${heading}</h2>
      ${body}
    </div>
  </div>
</body></html>`
}

export type SaleBank = { holder: string | null; bankName: string | null; iban: string | null; bic: string | null }

function bankTable(bank: SaleBank, totalCents: number, reference: string) {
  const row = (k: string, v: string) => `<tr><td style="padding:6px 0;color:#7A7670;width:140px;">${k}</td><td style="padding:6px 0;font-weight:600;">${esc(v)}</td></tr>`
  return `<table style="width:100%;border-collapse:collapse;background:#F8F7F4;border-radius:12px;padding:16px;margin:16px 0;display:block;">
    ${row('Betrag', formatEuro(totalCents))}
    ${bank.holder ? row('Empfänger', bank.holder) : ''}
    ${bank.iban ? row('IBAN', bank.iban) : ''}
    ${bank.bic ? row('BIC', bank.bic) : ''}
    ${bank.bankName ? row('Bank', bank.bankName) : ''}
    ${row('Verwendungszweck', reference)}
  </table>`
}

export async function sendOrderPlacedEmails(o: {
  studio: string
  photographerEmail: string | null
  clientName: string
  clientEmail: string
  galleryTitle: string
  galleryUrl: string
  photoCount: number
  /** Included photos picked in the same order (already unlocked) */
  freeCount?: number
  isBundle: boolean
  totalCents: number
  reference: string
  bank: SaleBank
  galleryId: string
  orderId: string
}) {
  const what = o.isBundle ? `alle ${o.photoCount} zusätzlichen Fotos` : `${o.photoCount} ${o.photoCount === 1 ? 'Foto' : 'Fotos'}`
  const free = o.freeCount ?? 0
  const freeLine = free > 0
    ? `<p>${free === 1 ? 'Dein inklusives Foto ist' : `Deine ${free} inklusiven Fotos sind`} schon freigeschaltet und ${free === 1 ? 'kann' : 'können'} heruntergeladen werden.</p>`
    : ''
  const clientHtml = shell(o.studio, 'Danke für deine Bestellung!', `
    <p>Hallo ${esc(o.clientName)},</p>
    <p>du hast in der Galerie <strong>${esc(o.galleryTitle)}</strong> ${what} bestellt.</p>
    ${freeLine}
    <p>Bitte überweise den Betrag mit diesem Verwendungszweck:</p>
    ${bankTable(o.bank, o.totalCents, o.reference)}
    <div style="text-align:center;margin:8px 0 16px;">
      <img src="${APP_URL}/api/sale-qr/${o.orderId}" alt="GiroCode" width="180" height="180" style="display:inline-block;width:180px;height:180px;" />
      <p style="color:#7A7670;font-size:13px;margin:6px 0 0;">Mit deiner Banking-App scannen – alle Daten sind dann schon ausgefüllt.</p>
    </div>
    <p>Sobald die Zahlung eingegangen ist, werden die Fotos in deiner Galerie ohne Wasserzeichen freigeschaltet und du bekommst eine E-Mail.</p>
    <p style="margin-top:24px;"><a href="${o.galleryUrl}" style="display:inline-block;background:#1A1A18;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Zur Galerie</a></p>
    <p style="color:#7A7670;font-size:13px;margin-top:24px;">Fragen? Antworte einfach auf diese E-Mail.</p>`)

  await resend.emails.send({
    from: `${o.studio} <noreply@fotonizer.com>`,
    to: o.clientEmail,
    replyTo: o.photographerEmail || undefined,
    subject: `Deine Bestellung – ${o.galleryTitle}`,
    html: clientHtml,
  }).catch(err => console.error('[sale] client email failed', err))

  if (o.photographerEmail) {
    const html = shell('Fotonizer', 'Neue Fotobestellung', `
      <p><strong>${esc(o.clientName)}</strong> (${esc(o.clientEmail)}) hat in <strong>${esc(o.galleryTitle)}</strong> ${what} bestellt${free > 0 ? ` und ${free} inklusive ${free === 1 ? 'Foto' : 'Fotos'} ausgewählt (schon freigeschaltet)` : ''}.</p>
      <p>Betrag: <strong>${formatEuro(o.totalCents)}</strong> · Verwendungszweck: <strong>${esc(o.reference)}</strong></p>
      <p>Sobald das Geld da ist, klicke in der Galerie auf „Bezahlt“. Die Fotos werden dann automatisch freigeschaltet.</p>
      <p style="margin-top:24px;"><a href="${APP_URL}/dashboard/galleries/${o.galleryId}" style="display:inline-block;background:#1A1A18;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Galerie öffnen</a></p>`)
    await resend.emails.send({
      from: 'Fotonizer <noreply@fotonizer.com>',
      to: o.photographerEmail,
      subject: `Neue Bestellung: ${formatEuro(o.totalCents)} – ${o.galleryTitle}`,
      html,
    }).catch(err => console.error('[sale] photographer email failed', err))
  }
}

export async function sendOrderPaidEmail(o: {
  studio: string
  photographerEmail: string | null
  clientName: string
  clientEmail: string
  galleryTitle: string
  galleryUrl: string
  photoCount: number
}) {
  const html = shell(o.studio, 'Deine Fotos sind freigeschaltet', `
    <p>Hallo ${esc(o.clientName)},</p>
    <p>deine Zahlung ist angekommen – danke! ${o.photoCount} ${o.photoCount === 1 ? 'Foto ist' : 'Fotos sind'} jetzt in der Galerie <strong>${esc(o.galleryTitle)}</strong> ohne Wasserzeichen und in voller Auflösung verfügbar.</p>
    <p style="margin-top:24px;"><a href="${o.galleryUrl}" style="display:inline-block;background:#1A1A18;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Zur Galerie</a></p>`)
  await resend.emails.send({
    from: `${o.studio} <noreply@fotonizer.com>`,
    to: o.clientEmail,
    replyTo: o.photographerEmail || undefined,
    subject: `Deine Fotos sind freigeschaltet – ${o.galleryTitle}`,
    html,
  }).catch(err => console.error('[sale] paid email failed', err))
}

/** The client picked only included photos: they are unlocked already. */
export async function sendFreeSelectionEmails(o: {
  studio: string
  photographerEmail: string | null
  clientName: string
  clientEmail: string
  galleryTitle: string
  galleryUrl: string
  galleryId: string
  freeCount: number
}) {
  const n = `${o.freeCount} ${o.freeCount === 1 ? 'Foto' : 'Fotos'}`
  const html = shell(o.studio, 'Deine Auswahl ist freigeschaltet', `
    <p>Hallo ${esc(o.clientName)},</p>
    <p>danke für deine Auswahl! ${o.freeCount === 1 ? 'Dein Foto' : `Deine ${n}`} in der Galerie <strong>${esc(o.galleryTitle)}</strong> ${o.freeCount === 1 ? 'ist' : 'sind'} jetzt ohne Wasserzeichen und in voller Auflösung verfügbar.</p>
    <p>Weitere Fotos kannst du jederzeit in der Galerie dazukaufen.</p>
    <p style="margin-top:24px;"><a href="${o.galleryUrl}" style="display:inline-block;background:#1A1A18;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Zur Galerie</a></p>`)
  await resend.emails.send({
    from: `${o.studio} <noreply@fotonizer.com>`,
    to: o.clientEmail,
    replyTo: o.photographerEmail || undefined,
    subject: `Deine Fotos sind freigeschaltet – ${o.galleryTitle}`,
    html,
  }).catch(err => console.error('[sale] free selection email failed', err))

  if (o.photographerEmail) {
    const ph = shell('Fotonizer', 'Kunde hat Fotos ausgewählt', `
      <p><strong>${esc(o.clientName)}</strong> (${esc(o.clientEmail)}) hat in <strong>${esc(o.galleryTitle)}</strong> ${n} aus den inklusiven Fotos ausgewählt. Sie sind schon freigeschaltet.</p>
      <p style="margin-top:24px;"><a href="${APP_URL}/dashboard/galleries/${o.galleryId}" style="display:inline-block;background:#1A1A18;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">Galerie öffnen</a></p>`)
    await resend.emails.send({
      from: 'Fotonizer <noreply@fotonizer.com>',
      to: o.photographerEmail,
      subject: `${o.clientName} hat ${n} ausgewählt – ${o.galleryTitle}`,
      html: ph,
    }).catch(err => console.error('[sale] free selection photographer email failed', err))
  }
}
