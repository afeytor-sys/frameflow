'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ShoppingBag, X, Loader2, Check, Copy, Plus, Gift } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { epcPayload, formatEuro, saleQuote } from '@/lib/gallerySales'

export type SaleConfig = {
  pricePerPhotoCents: number | null
  bundlePriceCents: number | null
  /** Photos the gallery includes for free, and how many are still left */
  freeTotal?: number
  freeRemaining?: number
}

/** Small pill on a locked photo: add to / remove from the cart. */
export function SaleBadge({ inCart, priceCents, onToggle, large = false, freeMode = false }: {
  inCart: boolean; priceCents: number | null; onToggle: () => void; large?: boolean
  /** The gallery still has included photos: "Auswählen" instead of "Kaufen" */
  freeMode?: boolean
}) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onToggle() }}
      className={
        'flex items-center gap-1.5 rounded-full font-semibold shadow-lg transition-all ' +
        (large ? 'px-4 py-2 text-[13px] ' : 'px-3 py-1.5 text-[12px] ') +
        (inCart ? 'bg-emerald-500 text-white' : 'bg-white/95 text-black hover:bg-white')
      }
    >
      {inCart
        ? <><Check className="w-3.5 h-3.5" />{freeMode ? 'Ausgewählt' : 'Im Warenkorb'}</>
        : priceCents === 0 && freeMode
          ? <><Plus className="w-3.5 h-3.5" />Auswählen · inklusive</>
          : <><Plus className="w-3.5 h-3.5" />Kaufen{priceCents ? ` · ${formatEuro(priceCents)}` : ''}</>}
    </button>
  )
}

type OrderResult = {
  reference: string
  totalCents: number
  isBundle: boolean
  photoCount: number
  freeCount: number
  bank: { holder: string | null; bankName: string | null; iban: string | null; bic: string | null } | null
}

export default function SaleCart({
  galleryId, sale, cartIds, lockedCount, onAddAll, onSetCart, onClear, defaultName, defaultEmail, open, onOpenChange,
}: {
  galleryId: string
  sale: SaleConfig
  cartIds: string[]
  lockedCount: number
  onAddAll: () => void
  onSetCart: (ids: string[]) => void
  /** The checkout modal is opened from outside too (cart button in the toolbar) */
  open: boolean
  onOpenChange: (open: boolean) => void
  onClear: () => void
  defaultName?: string
  defaultEmail?: string
}) {
  const setOpen = onOpenChange
  const [name, setName] = useState(defaultName ?? '')
  const [email, setEmail] = useState(defaultEmail ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<OrderResult | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  // Cart before "Alle Fotos nehmen", so the client can go back to it
  const [beforeAll, setBeforeAll] = useState<string[] | null>(null)

  const count = cartIds.length
  const freeRemaining = sale.freeRemaining ?? 0
  const freeTotal = sale.freeTotal ?? 0
  const { totalCents, isBundle, freeCount, paidCount } = saleQuote(count, lockedCount, freeRemaining, sale.pricePerPhotoCents, sale.bundlePriceCents)
  const bundle = sale.bundlePriceCents && sale.bundlePriceCents > 0 ? sale.bundlePriceCents : null
  // Offer the bundle only when it really is cheaper than buying all one by one
  const allQuote = saleQuote(lockedCount, lockedCount, freeRemaining, sale.pricePerPhotoCents, sale.bundlePriceCents)
  const singleTotal = (sale.pricePerPhotoCents ?? 0) * (count - freeCount)
  const canBuy = (sale.pricePerPhotoCents ?? 0) > 0 || !!bundle
  const onlyFree = count > 0 && totalCents === 0
  // Fotos beyond the free quota but no price set: can't be ordered
  const blocked = paidCount > 0 && totalCents === 0

  if (count === 0 && !open && freeRemaining === 0) return null

  const submit = async () => {
    setSubmitting(true); setError(null)
    try {
      const res = await fetch(`/api/galleries/${galleryId}/sale/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, photoIds: cartIds, all: isBundle, path: window.location.pathname }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Bestellung fehlgeschlagen')
      setResult(json)
      onClear()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bestellung fehlgeschlagen')
    } finally {
      setSubmitting(false)
    }
  }

  const copy = (label: string, value: string) => {
    void navigator.clipboard.writeText(value).then(() => { setCopied(label); setTimeout(() => setCopied(null), 1500) })
  }

  const close = () => { setOpen(false); setResult(null); setError(null) }

  return (
    <>
      {count === 0 && !open && freeRemaining > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md pointer-events-none">
          <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#111110]/90 text-white shadow-2xl backdrop-blur">
            <Gift className="w-5 h-5 flex-shrink-0" />
            <span className="text-[13px] leading-snug">
              <strong>{freeRemaining === freeTotal ? `${freeTotal} Fotos inklusive` : `Noch ${freeRemaining} von ${freeTotal} Fotos inklusive`}</strong>
              {' – '}tippe bei deinen Favoriten auf „Auswählen“.
            </span>
          </div>
        </div>
      )}

      {count > 0 && !open && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md">
          <button
            onClick={() => setOpen(true)}
            className="w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#111110] text-white shadow-2xl"
          >
            <ShoppingBag className="w-5 h-5 flex-shrink-0" />
            <span className="text-[14px] font-medium">
              {isBundle ? `Alle ${lockedCount} Fotos` : `${count} ${count === 1 ? 'Foto' : 'Fotos'}`}
              {freeRemaining > 0 && <span className="text-white/60"> · {freeCount}/{freeRemaining} inklusive</span>}
            </span>
            <span className="ml-auto text-[14px] font-semibold">{onlyFree ? '0 €' : formatEuro(totalCents)}</span>
            <span className="text-[13px] font-semibold px-3 py-1 rounded-lg bg-white text-black">{onlyFree ? 'Weiter' : 'Zur Kasse'}</span>
          </button>
        </div>
      )}

      {open && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center p-0 sm:p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={close}>
          <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white text-[#111110] rounded-t-2xl sm:rounded-2xl p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center mb-4">
              <h3 className="text-[18px] font-semibold tracking-tight !text-[#111110]">{result ? (result.bank ? 'Danke für deine Bestellung!' : 'Deine Fotos sind freigeschaltet') : onlyFree ? 'Deine Auswahl' : 'Warenkorb'}</h3>
              <button onClick={close} className="ml-auto p-1.5 rounded-lg hover:bg-black/5" aria-label="Schließen"><X className="w-5 h-5" /></button>
            </div>

            {result && !result.bank ? (
              <div className="space-y-4 text-[14px] leading-relaxed">
                <p>Danke! {result.freeCount === 1 ? 'Dein Foto ist' : `Deine ${result.freeCount} Fotos sind`} jetzt ohne Wasserzeichen und in voller Auflösung verfügbar. Wir haben dir auch eine E-Mail geschickt.</p>
                <button onClick={() => window.location.reload()} className="w-full py-3 rounded-xl bg-[#111110] text-white font-semibold">Fotos ansehen</button>
              </div>
            ) : result && result.bank ? (
              <div className="space-y-4 text-[14px] leading-relaxed">
                {result.freeCount > 0 && (
                  <p className="rounded-xl bg-emerald-50 text-emerald-800 px-4 py-3 text-[13px]">
                    <Check className="w-4 h-4 inline -mt-0.5 mr-1" />
                    {result.freeCount === 1 ? 'Dein inklusives Foto ist' : `Deine ${result.freeCount} inklusiven Fotos sind`} schon freigeschaltet.
                  </p>
                )}
                <p>Bitte überweise <strong>{formatEuro(result.totalCents)}</strong> mit diesem Verwendungszweck. Sobald das Geld da ist, werden die Fotos ohne Wasserzeichen freigeschaltet und du bekommst eine E-Mail.</p>
                <div className="rounded-xl bg-[#F6F4F0] p-4 space-y-2">
                  {([
                    ['Betrag', formatEuro(result.totalCents)],
                    ['Empfänger', result.bank?.holder],
                    ['IBAN', result.bank?.iban],
                    ['BIC', result.bank?.bic],
                    ['Bank', result.bank?.bankName],
                    ['Verwendungszweck', result.reference],
                  ] as [string, string | null | undefined][]).filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-2">
                      <span className="text-black/50 w-32 flex-shrink-0 text-[13px]">{k}</span>
                      <span className="font-semibold break-all">{v}</span>
                      {(k === 'IBAN' || k === 'Verwendungszweck') && (
                        <button onClick={() => copy(k, v!.replace(/\s/g, k === 'IBAN' ? '' : ' '))} className="ml-auto p-1 rounded hover:bg-black/5" aria-label={`${k} kopieren`}>
                          {copied === k ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-black/50" />}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {result.bank.iban && (
                  <div className="flex items-center gap-4 rounded-xl border border-black/10 p-4">
                    <QRCodeSVG
                      value={epcPayload({ name: result.bank.holder ?? '', iban: result.bank.iban, bic: result.bank.bic, amountCents: result.totalCents, reference: result.reference })}
                      size={120}
                      level="M"
                      className="flex-shrink-0"
                    />
                    <p className="text-[13px] text-black/60">
                      <strong className="text-black">Mit der Banking-App scannen</strong><br />
                      Empfänger, IBAN, Betrag und Verwendungszweck sind dann schon ausgefüllt (GiroCode).
                    </p>
                  </div>
                )}
                <p className="text-black/50 text-[13px]">Die Zahlungsdaten haben wir dir auch per E-Mail geschickt.</p>
                <button onClick={() => (result.freeCount > 0 ? window.location.reload() : close())} className="w-full py-3 rounded-xl bg-[#111110] text-white font-semibold">Fertig</button>
              </div>
            ) : count === 0 ? (
              <div className="space-y-4 text-[14px] leading-relaxed">
                <p className="text-black/70">
                  {freeRemaining > 0
                    ? <>Du kannst noch <strong className="text-black">{freeRemaining} {freeRemaining === 1 ? 'Foto' : 'Fotos'} inklusive</strong> auswählen. Tippe bei deinen Favoriten auf „Auswählen“.</>
                    : <>Noch keine Fotos im Warenkorb. Tippe bei den Fotos mit Wasserzeichen auf „Kaufen“.</>}
                </p>
                {allQuote.isBundle && canBuy && (
                  <button onClick={() => { setBeforeAll([]); onAddAll() }} className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-black/10 hover:bg-black/[0.03] text-[14px]">
                    <span>Alle {lockedCount} Fotos nehmen</span>
                    <span className="ml-auto font-semibold">{formatEuro(allQuote.totalCents)}</span>
                  </button>
                )}
                <button onClick={close} className="w-full py-3 rounded-xl bg-[#111110] text-white font-semibold">Fotos ansehen</button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#F6F4F0] p-4 text-[14px] space-y-1.5">
                  {freeCount > 0 && (
                    <div className="flex"><span>{freeCount} {freeCount === 1 ? 'Foto' : 'Fotos'} inklusive</span><span className="ml-auto font-semibold">0 €</span></div>
                  )}
                  {isBundle ? (
                    <div className="flex"><span>{freeCount > 0 ? `Alle weiteren ${paidCount} Fotos` : `Alle ${lockedCount} zusätzlichen Fotos`}</span><span className="ml-auto font-semibold">{formatEuro(totalCents)}</span></div>
                  ) : paidCount > 0 && (
                    <div className="flex"><span>{paidCount} × {formatEuro(sale.pricePerPhotoCents ?? 0)}</span><span className="ml-auto font-semibold">{formatEuro(totalCents)}</span></div>
                  )}
                  {(freeCount > 0 && paidCount > 0) && (
                    <div className="flex pt-1.5 border-t border-black/10"><span>Gesamt</span><span className="ml-auto font-semibold">{formatEuro(totalCents)}</span></div>
                  )}
                  {isBundle && (
                    <button
                      onClick={() => {
                        if (beforeAll && beforeAll.length > 0 && beforeAll.length < lockedCount) { onSetCart(beforeAll); setBeforeAll(null) }
                        else if (count >= lockedCount) { onClear(); setOpen(false) }
                        else setOpen(false)
                      }}
                      className="text-[13px] underline underline-offset-2 text-black/60 hover:text-black"
                    >
                      {beforeAll && beforeAll.length > 0 && beforeAll.length < lockedCount
                        ? `Doch nur meine ${beforeAll.length} ${beforeAll.length === 1 ? 'Foto' : 'Fotos'}`
                        : 'Doch nur einzelne Fotos auswählen'}
                    </button>
                  )}
                  {isBundle && singleTotal > totalCents && count < lockedCount && (
                    <p className="text-emerald-700 text-[13px]">Das Paket ist günstiger als einzeln – du bekommst alle {lockedCount} Fotos.</p>
                  )}
                  {freeRemaining > count && (
                    <p className="text-black/60 text-[13px]">Du kannst noch {freeRemaining - count} {freeRemaining - count === 1 ? 'Foto' : 'Fotos'} inklusive auswählen.</p>
                  )}
                  {blocked && (
                    <p className="text-red-600 text-[13px]">Es sind nur {freeRemaining} Fotos inklusive. Bitte entferne {paidCount} {paidCount === 1 ? 'Foto' : 'Fotos'}.</p>
                  )}
                </div>

                {allQuote.isBundle && !isBundle && canBuy && (
                  <button onClick={() => { setBeforeAll(cartIds); onAddAll() }} className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-black/10 hover:bg-black/[0.03] text-[14px]">
                    <span>Alle {lockedCount} Fotos nehmen</span>
                    <span className="ml-auto font-semibold">{formatEuro(allQuote.totalCents)}</span>
                  </button>
                )}

                <div className="space-y-2">
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Dein Name" className="w-full px-4 py-3 rounded-xl border border-black/15 !bg-white !text-[#111110] placeholder:text-black/40 text-[14px] outline-none focus:border-black/40" />
                  <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Deine E-Mail" className="w-full px-4 py-3 rounded-xl border border-black/15 !bg-white !text-[#111110] placeholder:text-black/40 text-[14px] outline-none focus:border-black/40" />
                </div>
                <p className="text-[12px] text-black/50">
                  {onlyFree
                    ? 'Die Auswahl ist endgültig. Die Fotos werden sofort ohne Wasserzeichen freigeschaltet.'
                    : freeCount > 0
                      ? 'Die inklusiven Fotos werden sofort freigeschaltet. Die weiteren bezahlst du per Überweisung – die Bankdaten siehst du nach der Bestellung und bekommst sie per E-Mail.'
                      : 'Bezahlung per Überweisung. Nach der Bestellung siehst du die Bankdaten und bekommst sie per E-Mail.'}
                </p>
                {error && <p className="text-[13px] text-red-600">{error}</p>}
                <div className="flex gap-2">
                  <button onClick={onClear} className="px-4 py-3 rounded-xl text-[14px] text-black/60 hover:bg-black/5">Leeren</button>
                  <button
                    onClick={submit}
                    disabled={submitting || !name.trim() || !email.includes('@') || count === 0 || blocked}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#111110] text-white font-semibold disabled:opacity-40"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    {onlyFree ? `Auswahl bestätigen · ${count} ${count === 1 ? 'Foto' : 'Fotos'}` : `Zahlungspflichtig bestellen · ${formatEuro(totalCents)}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
