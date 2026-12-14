'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Loader2, Type, ImageIcon, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import { getPhotoUrl } from '@/lib/utils'
import { DENSE_WATERMARK_ANGLE, denseWatermarkCenters, tileWatermarkOrigins, type WatermarkPosition } from '@/lib/gallerySales'

export type WatermarkState = {
  watermark_url: string | null
  watermark_position: WatermarkPosition
  watermark_opacity: number
  watermark_scale: number
}

type Mode = 'text' | 'logo'

/** Renders the text watermark to a transparent PNG in the browser. */
async function renderTextPng(text: string, font: 'serif' | 'sans', color: 'white' | 'black'): Promise<Blob> {
  const size = 160
  const family = font === 'serif' ? 'Georgia, "Times New Roman", serif' : '"Helvetica Neue", Arial, sans-serif'
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = `600 ${size}px ${family}`
  const w = Math.ceil(ctx.measureText(text).width) + 80
  canvas.width = w
  canvas.height = Math.ceil(size * 1.5)
  ctx.font = `600 ${size}px ${family}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.shadowColor = color === 'white' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.35)'
  ctx.shadowBlur = 12
  ctx.fillStyle = color === 'white' ? '#ffffff' : '#111111'
  ctx.fillText(text, w / 2, canvas.height / 2)
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('PNG'))), 'image/png'))
}

const POSITIONS: { key: WatermarkPosition; label: string }[] = [
  { key: 'center', label: 'Mitte' },
  { key: 'tile', label: 'Gekachelt' },
  { key: 'dense', label: 'Dicht' },
  { key: 'bottom-right', label: 'Unten rechts' },
]

export default function WatermarkModal({
  initial, studioName, samplePhotoUrl, onClose, onSaved,
}: {
  initial: WatermarkState | null
  studioName: string
  samplePhotoUrl: string | null
  onClose: () => void
  onSaved: (s: WatermarkState) => void
}) {
  const [mode, setMode] = useState<Mode>(initial?.watermark_url ? 'logo' : 'text')
  const [text, setText] = useState(`© ${studioName}`.trim())
  const [font, setFont] = useState<'serif' | 'sans'>('serif')
  const [color, setColor] = useState<'white' | 'black'>('white')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [position, setPosition] = useState<WatermarkPosition>(initial?.watermark_position ?? 'center')
  const [opacity, setOpacity] = useState(initial?.watermark_opacity ?? 40)
  const [scale, setScale] = useState(initial?.watermark_scale ?? 40)
  const [previewUrl, setPreviewUrl] = useState<string | null>(initial?.watermark_url ?? null)
  const [saving, setSaving] = useState(false)
  // Width / height of the mark image, for the "dense" preview layout
  const [markAspect, setMarkAspect] = useState(8)
  useEffect(() => {
    if (!previewUrl) return
    const img = new Image()
    img.onload = () => { if (img.naturalWidth && img.naturalHeight) setMarkAspect(img.naturalWidth / img.naturalHeight) }
    img.src = previewUrl
  }, [previewUrl])
  const fileRef = useRef<HTMLInputElement>(null)

  // Live preview of the mark itself
  useEffect(() => {
    let revoke: string | null = null
    let cancelled = false
    ;(async () => {
      if (mode === 'text') {
        if (!text.trim()) { setPreviewUrl(null); return }
        const blob = await renderTextPng(text.trim(), font, color)
        if (cancelled) return
        revoke = URL.createObjectURL(blob)
        setPreviewUrl(revoke)
      } else if (logoFile) {
        revoke = URL.createObjectURL(logoFile)
        setPreviewUrl(revoke)
      } else {
        setPreviewUrl(initial?.watermark_url ?? null)
      }
    })()
    return () => { cancelled = true; if (revoke) URL.revokeObjectURL(revoke) }
  }, [mode, text, font, color, logoFile, initial?.watermark_url])

  const save = async () => {
    setSaving(true)
    try {
      const form = new FormData()
      form.set('position', position)
      form.set('opacity', String(opacity))
      form.set('scale', String(scale))
      if (mode === 'text') {
        if (!text.trim()) throw new Error('Bitte einen Text eingeben')
        form.set('file', new File([await renderTextPng(text.trim(), font, color)], 'watermark.png', { type: 'image/png' }))
      } else if (logoFile) {
        form.set('file', logoFile)
      } else if (!initial?.watermark_url) {
        throw new Error('Bitte ein Logo hochladen')
      }
      const res = await fetch('/api/watermark', { method: 'POST', body: form })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Speichern fehlgeschlagen')
      toast.success('Wasserzeichen gespeichert')
      onSaved(json)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Speichern fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  const markStyle: React.CSSProperties = { opacity: opacity / 100 }
  // Same layouts the server burns in; the preview box is 3:2 (1000 x 667 units).
  const denseMarkW = 1000 * Math.min(scale, 45) / 100
  const overlay = previewUrl && (
    position === 'dense' ? (
      <div className="absolute inset-0 pointer-events-none overflow-hidden" style={markStyle}>
        {denseWatermarkCenters(1000, 667, denseMarkW, denseMarkW / markAspect).map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={previewUrl} alt="" className="absolute max-w-none" style={{
            width: `${denseMarkW / 10}%`,
            left: `${(c.x - denseMarkW / 2) / 10}%`,
            top: `${(c.y - denseMarkW / markAspect / 2) / 6.67}%`,
            transform: `rotate(${DENSE_WATERMARK_ANGLE}deg)`,
          }} />
        ))}
      </div>
    ) : position === 'tile' ? (
      <div className="absolute inset-0 pointer-events-none overflow-hidden" style={markStyle}>
        {tileWatermarkOrigins(1000, 667, denseMarkW, denseMarkW / markAspect).map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={previewUrl} alt="" className="absolute max-w-none" style={{
            width: `${denseMarkW / 10}%`, left: `${c.x / 10}%`, top: `${c.y / 6.67}%`,
          }} />
        ))}
      </div>
    ) : position === 'bottom-right' ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={previewUrl} alt="" className="absolute pointer-events-none" style={{ ...markStyle, width: `${Math.min(scale, 60)}%`, right: '3%', bottom: '3%' }} />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={previewUrl} alt="" className="absolute pointer-events-none left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ ...markStyle, width: `${Math.min(scale, 95)}%` }} />
    )
  )

  const seg = (active: boolean): React.CSSProperties => active
    ? { background: 'var(--text-primary)', color: 'var(--bg-surface)' }
    : { background: 'var(--bg-hover)', color: 'var(--text-primary)' }

  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl p-6" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center mb-5">
          <div>
            <h3 className="text-[17px] font-semibold" style={{ color: 'var(--text-primary)' }}>Wasserzeichen</h3>
            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Wird in die Vorschau der Fotos zum Kauf eingebrannt. Deine Originale bleiben unverändert.</p>
          </div>
          <button onClick={onClose} className="ml-auto p-1.5 rounded-lg" style={{ color: 'var(--text-muted)' }} aria-label="Schließen"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid md:grid-cols-[1fr_280px] gap-6">
          <div className="relative rounded-xl overflow-hidden aspect-[3/2]" style={{ background: '#2a2a28' }}>
            {samplePhotoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={getPhotoUrl(samplePhotoUrl, 1000, 75, 'cover')} alt="" className="absolute inset-0 w-full h-full object-cover" />
            )}
            {overlay}
          </div>

          <div className="space-y-4 text-[13px]" style={{ color: 'var(--text-primary)' }}>
            <div className="flex gap-1.5">
              <button onClick={() => setMode('text')} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-semibold" style={seg(mode === 'text')}><Type className="w-3.5 h-3.5" />Text</button>
              <button onClick={() => setMode('logo')} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-semibold" style={seg(mode === 'logo')}><ImageIcon className="w-3.5 h-3.5" />Logo</button>
            </div>

            {mode === 'text' ? (
              <div className="space-y-2">
                <input value={text} onChange={e => setText(e.target.value)} className="input-base w-full" placeholder="© Dein Studio" maxLength={60} />
                <div className="flex gap-1.5">
                  <button onClick={() => setFont('serif')} className="flex-1 py-1.5 rounded-lg" style={{ ...seg(font === 'serif'), fontFamily: 'Georgia, serif' }}>Serif</button>
                  <button onClick={() => setFont('sans')} className="flex-1 py-1.5 rounded-lg" style={seg(font === 'sans')}>Sans</button>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => setColor('white')} className="flex-1 py-1.5 rounded-lg" style={seg(color === 'white')}>Weiß</button>
                  <button onClick={() => setColor('black')} className="flex-1 py-1.5 rounded-lg" style={seg(color === 'black')}>Schwarz</button>
                </div>
              </div>
            ) : (
              <div>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => setLogoFile(e.target.files?.[0] ?? null)} />
                <button onClick={() => fileRef.current?.click()} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed" style={{ borderColor: 'var(--border-color)' }}>
                  <Upload className="w-4 h-4" />{logoFile ? logoFile.name : initial?.watermark_url ? 'Anderes Logo wählen' : 'Logo hochladen (PNG mit Transparenz)'}
                </button>
              </div>
            )}

            <div>
              <p className="mb-1.5 font-medium">Position</p>
              <div className="grid grid-cols-2 gap-1.5">
                {POSITIONS.map(p => (
                  <button key={p.key} onClick={() => setPosition(p.key)} className="flex-1 py-1.5 rounded-lg text-[12px]" style={seg(position === p.key)}>{p.label}</button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="flex font-medium mb-1">Deckkraft <span className="ml-auto tabular-nums" style={{ color: 'var(--text-muted)' }}>{opacity}%</span></span>
              <input type="range" min={5} max={100} value={opacity} onChange={e => setOpacity(Number(e.target.value))} className="w-full" />
            </label>
            <label className="block">
              <span className="flex font-medium mb-1">Größe <span className="ml-auto tabular-nums" style={{ color: 'var(--text-muted)' }}>{scale}%</span></span>
              <input type="range" min={10} max={100} value={scale} onChange={e => setScale(Number(e.target.value))} className="w-full" />
            </label>

            <button onClick={save} disabled={saving} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-white disabled:opacity-50" style={{ background: 'var(--cta-bg, #111110)' }}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}Speichern
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
