'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Euro, Stamp, Check, X, Loader2, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { formatEuro } from '@/lib/gallerySales'
import { cn } from '@/lib/utils'
import WatermarkModal, { type WatermarkState } from './WatermarkModal'

type Order = {
  id: string
  photo_ids: string[]
  free_photo_ids: string[] | null
  is_bundle: boolean
  client_name: string
  client_email: string
  total_cents: number
  payment_reference: string
  status: 'pending' | 'paid' | 'cancelled'
  created_at: string
  paid_at: string | null
}

type SalePhoto = { id: string; for_sale?: boolean; sale_unlocked?: boolean; storage_url: string }

const toCents = (v: string) => {
  const n = Number(v.replace(',', '.'))
  return v.trim() === '' || !Number.isFinite(n) || n < 0 ? null : Math.round(n * 100)
}
const plural = (n: number) => `${n} ${n === 1 ? 'Foto' : 'Fotos'}`
function orderLabel(o: { photo_ids: string[]; free_photo_ids: string[] | null; is_bundle: boolean }) {
  const free = o.free_photo_ids?.length ?? 0
  const paid = o.photo_ids.length - free
  const parts = []
  if (free > 0) parts.push(`${plural(free)} inklusive`)
  if (paid > 0) parts.push(o.is_bundle ? (free > 0 ? `alle weiteren ${paid}` : `Alle ${plural(paid)}`) : `${plural(paid)} gekauft`)
  return parts.join(' + ')
}
const toEuroInput = (c: number | null | undefined) => (c == null ? '' : (c / 100).toFixed(2).replace('.', ','))

export default function GallerySalePanel({
  galleryId, photographerId, studioName, photos, salePriceCents, saleBundlePriceCents, saleFreeCount,
  galleryUrl, watermarkOpen, onWatermarkOpenChange, onWatermarkSaved, onUnlocked, onPricesSaved,
}: {
  galleryId: string
  photographerId: string
  studioName: string
  photos: SalePhoto[]
  salePriceCents: number | null
  saleBundlePriceCents: number | null
  saleFreeCount: number
  galleryUrl: string | null
  watermarkOpen: boolean
  onWatermarkOpenChange: (open: boolean) => void
  /** Called after the watermark changed, with whether one existed before. */
  onWatermarkSaved: (hadOne: boolean) => void
  onUnlocked: (photoIds: string[]) => void
  onPricesSaved: (price: number | null, bundle: number | null, freeCount: number) => void
}) {
  const supabase = createClient()
  const [expanded, setExpanded] = useState(false)
  const [price, setPrice] = useState(toEuroInput(salePriceCents))
  const [bundle, setBundle] = useState(toEuroInput(saleBundlePriceCents))
  const [freeInput, setFreeInput] = useState(saleFreeCount > 0 ? String(saleFreeCount) : '')
  const [orders, setOrders] = useState<Order[]>([])
  const [busyOrder, setBusyOrder] = useState<string | null>(null)
  const [watermark, setWatermark] = useState<WatermarkState | null>(null)
  const [hasBank, setHasBank] = useState(true)

  const forSale = photos.filter(p => p.for_sale)
  const sold = forSale.filter(p => p.sale_unlocked).length
  const open = forSale.length - sold
  const pending = orders.filter(o => o.status === 'pending')

  const loadOrders = useCallback(async () => {
    const { data } = await supabase
      .from('gallery_orders')
      .select('id, photo_ids, free_photo_ids, is_bundle, client_name, client_email, total_cents, payment_reference, status, created_at, paid_at')
      .eq('gallery_id', galleryId)
      .order('created_at', { ascending: false })
    const list = (data as Order[]) ?? []
    setOrders(list)
    // Open the panel by itself when an order waits for payment
    if (list.some(o => o.status === 'pending')) setExpanded(true)
  }, [galleryId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadOrders()
    void supabase
      .from('photographers')
      .select('watermark_url, watermark_position, watermark_opacity, watermark_scale, bank_iban')
      .eq('id', photographerId)
      .single()
      .then(({ data }) => {
        if (!data) return
        setWatermark({
          watermark_url: data.watermark_url, watermark_position: data.watermark_position,
          watermark_opacity: data.watermark_opacity, watermark_scale: data.watermark_scale,
        })
        setHasBank(!!data.bank_iban)
      })
  }, [loadOrders, photographerId]) // eslint-disable-line react-hooks/exhaustive-deps

  const shouldShow = forSale.length > 0 || orders.length > 0

  const savePrices = async () => {
    const p = toCents(price), b = toCents(bundle)
    const f = Math.min(1000, Math.max(0, Math.floor(Number(freeInput) || 0)))
    if (p === salePriceCents && b === saleBundlePriceCents && f === saleFreeCount) return
    const { error } = await supabase.from('galleries').update({ sale_price_cents: p, sale_bundle_price_cents: b, sale_free_count: f }).eq('id', galleryId)
    if (error) { toast.error('Einstellungen konnten nicht gespeichert werden'); return }
    toast.success('Gespeichert')
    onPricesSaved(p, b, f)
  }

  const orderAction = async (order: Order, action: 'paid' | 'cancel') => {
    if (action === 'paid' && !confirm(`Zahlung von ${formatEuro(order.total_cents)} (${order.payment_reference}) erhalten? Die Fotos werden freigeschaltet, ${order.client_name} bekommt eine E-Mail und die Rechnung wird erstellt (nicht verschickt).`)) return
    if (action === 'cancel' && !confirm('Bestellung stornieren?')) return
    setBusyOrder(order.id)
    try {
      const res = await fetch(`/api/galleries/${galleryId}/sale/orders/${order.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, galleryUrl }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Fehler')
      if (action === 'paid') {
        onUnlocked(json.unlocked ?? order.photo_ids)
        toast.success(json.invoiceId ? 'Bezahlt – Fotos freigeschaltet, Rechnung erstellt' : 'Bezahlt – Fotos freigeschaltet')
      } else {
        toast.success('Bestellung storniert')
      }
      await loadOrders()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehler')
    } finally {
      setBusyOrder(null)
    }
  }

  const watermarkModal = watermarkOpen && (
    <WatermarkModal
      initial={watermark}
      studioName={studioName}
      samplePhotoUrl={photos[0]?.storage_url ?? null}
      onClose={() => onWatermarkOpenChange(false)}
      onSaved={s => {
        const hadOne = !!watermark?.watermark_url
        setWatermark(s)
        onWatermarkOpenChange(false)
        onWatermarkSaved(hadOne)
      }}
    />
  )

  if (!shouldShow) return <>{watermarkModal}</>

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.18)' }}>
      {watermarkModal}
      <div className="flex items-center gap-2 px-3 py-2.5 cursor-pointer select-none" onClick={() => setExpanded(v => !v)}>
        <Euro className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#059669' }} />
        <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>Fotos zum Kauf</span>
        <span className="text-[11px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'rgba(16,185,129,0.12)', color: '#059669' }}>{open}</span>
        {sold > 0 && <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{sold} verkauft</span>}
        {pending.length > 0 && (
          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold" style={{ background: '#F59E0B', color: '#fff' }}>
            {pending.length} {pending.length === 1 ? 'Bestellung offen' : 'Bestellungen offen'}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={e => { e.stopPropagation(); onWatermarkOpenChange(true) }}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg"
            style={{ background: 'var(--bg-hover)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
          >
            <Stamp className="w-3 h-3" />Wasserzeichen
          </button>
          <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', expanded ? 'rotate-180' : '')} style={{ color: 'var(--text-muted)' }} />
        </div>
      </div>

      {expanded && (
        <div className="px-3 pb-3 space-y-3" style={{ borderTop: '1px solid rgba(16,185,129,0.15)' }}>
          {!hasBank && (
            <div className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg text-[12px]" style={{ background: 'rgba(245,158,11,0.1)', color: '#B45309' }}>
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              Ohne Bankverbindung können Kunden nicht bestellen.
              <Link href="/dashboard/settings" className="underline font-semibold">In den Einstellungen hinterlegen</Link>
            </div>
          )}
          <div className="flex flex-wrap items-end gap-3 pt-3">
            <label className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Inklusive Fotos
              <div className="relative mt-1">
                <input value={freeInput} onChange={e => setFreeInput(e.target.value.replace(/\D/g, ''))} onBlur={savePrices} inputMode="numeric" placeholder="0" className="input-base w-24" />
              </div>
            </label>
            <label className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Preis pro Foto
              <div className="relative mt-1">
                <input value={price} onChange={e => setPrice(e.target.value)} onBlur={savePrices} inputMode="decimal" placeholder="z. B. 8,00" className="input-base w-32 pr-7" />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px]">€</span>
              </div>
            </label>
            <label className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              {saleFreeCount > 0 ? 'Preis für alle weiteren' : `Preis für alle ${open > 0 ? open : ''} Fotos`}
              <div className="relative mt-1">
                <input value={bundle} onChange={e => setBundle(e.target.value)} onBlur={savePrices} inputMode="decimal" placeholder="optional" className="input-base w-32 pr-7" />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px]">€</span>
              </div>
            </label>
            <p className="text-[11px] pb-2 max-w-xs" style={{ color: 'var(--text-muted)' }}>
              Kunden sehen diese Fotos mit Wasserzeichen. „Inklusive“ dürfen sie gratis auswählen (sofort freigeschaltet), weitere kaufen sie einzeln oder alle zusammen per Überweisung.
            </p>
          </div>

          {orders.length > 0 && (
            <div className="rounded-lg overflow-hidden" style={{ border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
              {orders.map(o => (
                <div key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-[12px]" style={{ borderTop: '1px solid var(--border-color)' }}>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{o.client_name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{o.client_email}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{orderLabel(o)}</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{formatEuro(o.total_cents)}</span>
                  {o.total_cents > 0 && <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>{o.payment_reference}</span>}
                  <span style={{ color: 'var(--text-muted)' }}>{new Date(o.created_at).toLocaleDateString('de-DE')}</span>
                  <div className="ml-auto flex items-center gap-1.5">
                    {o.status === 'pending' ? (
                      <>
                        <button onClick={() => orderAction(o, 'cancel')} disabled={busyOrder === o.id} className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ color: 'var(--text-muted)' }}>
                          <X className="w-3 h-3" />Stornieren
                        </button>
                        <button onClick={() => orderAction(o, 'paid')} disabled={busyOrder === o.id} className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: '#059669' }}>
                          {busyOrder === o.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}Bezahlt – freischalten
                        </button>
                      </>
                    ) : o.status === 'paid' ? (
                      <span className="flex items-center gap-1 font-semibold" style={{ color: '#059669' }}><Check className="w-3 h-3" />{o.total_cents === 0 ? 'Freigeschaltet' : 'Bezahlt'}{o.paid_at ? ` am ${new Date(o.paid_at).toLocaleDateString('de-DE')}` : ''}</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Storniert</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
