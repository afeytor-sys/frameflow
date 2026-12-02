'use client'

import { useRef } from 'react'
import { Images, Upload, X, Loader2, Monitor, Smartphone, ImageIcon } from 'lucide-react'

interface Props {
  /** URL of the cover photo (uncropped), or null when none is chosen. */
  src: string | null
  filename?: string
  focalX: number
  focalY: number
  onFocalChange: (x: number, y: number) => void
  onPickFromGallery: () => void
  onUpload: () => void
  uploading: boolean
  onRemove: () => void
}

const clamp = (v: number) => Math.min(100, Math.max(0, Math.round(v)))

/**
 * Cover photo with its focus point. The whole photo is shown uncropped so the
 * point you click is the real point in the photo; next to it, live previews
 * show how the cover is cut on a computer and on a phone.
 */
export default function CoverFocusCard({
  src, filename, focalX, focalY, onFocalChange, onPickFromGallery, onUpload, uploading, onRemove,
}: Props) {
  const areaRef = useRef<HTMLDivElement>(null)

  const setFromPointer = (clientX: number, clientY: number) => {
    const r = areaRef.current?.getBoundingClientRect()
    if (!r || r.width === 0) return
    onFocalChange(clamp(((clientX - r.left) / r.width) * 100), clamp(((clientY - r.top) / r.height) * 100))
  }

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const m = moves[e.key]
    if (!m) return
    e.preventDefault()
    onFocalChange(clamp(focalX + m[0]), clamp(focalY + m[1]))
  }

  const pos = `${focalX}% ${focalY}%`
  const smallBtn = 'flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-lg transition-colors'

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
        <div className="min-w-0">
          <p className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>Titelbild</p>
          <p className="text-[11.5px] truncate" style={{ color: 'var(--text-muted)' }}>
            {src ? (filename || 'Eigenes Foto') : 'Das erste Bild, das deine Kunden sehen'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={onPickFromGallery} className={smallBtn} style={{ background: 'var(--bg-hover)', color: 'var(--text-primary)' }}>
            <Images className="w-3.5 h-3.5" />{src ? 'Anderes Foto' : 'Aus Galerie'}
          </button>
          <button onClick={onUpload} disabled={uploading} className={smallBtn} style={{ background: 'var(--bg-hover)', color: 'var(--text-primary)' }}>
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}Hochladen
          </button>
          {src && (
            <button onClick={onRemove} title="Titelbild entfernen" className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(232,76,26,0.08)', color: '#E84C1A' }}>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {!src ? (
        <button
          onClick={onPickFromGallery}
          className="w-full flex flex-col items-center justify-center gap-2 py-12 transition-colors"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          <ImageIcon className="w-7 h-7" />
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>Titelbild wählen</span>
          <span className="text-[12px]">Ohne Titelbild nehmen wir das erste Foto der Galerie</span>
        </button>
      ) : (
        <div className="grid md:grid-cols-[1.5fr_1fr] gap-0">
          {/* Focus point editor: whole photo, uncropped */}
          <div className="p-4 flex flex-col gap-2.5" style={{ borderRight: '1px solid var(--border-color)' }}>
            <div className="flex items-center justify-center rounded-xl p-2" style={{ background: '#121211', minHeight: 220 }}>
              <div
                ref={areaRef}
                role="slider"
                tabIndex={0}
                aria-label="Fokuspunkt"
                aria-valuetext={`${focalX}% von links, ${focalY}% von oben`}
                onKeyDown={onKey}
                onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setFromPointer(e.clientX, e.clientY) }}
                onPointerMove={e => { if (e.buttons === 1) setFromPointer(e.clientX, e.clientY) }}
                className="relative inline-block cursor-crosshair select-none touch-none outline-none focus-visible:ring-2"
                style={{ maxWidth: '100%', lineHeight: 0 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" draggable={false} className="block pointer-events-none" style={{ maxWidth: '100%', maxHeight: 360, width: 'auto', height: 'auto' }} />
                {/* Guides */}
                <div className="absolute top-0 bottom-0 w-px pointer-events-none" style={{ left: `${focalX}%`, background: 'rgba(255,255,255,0.55)' }} />
                <div className="absolute left-0 right-0 h-px pointer-events-none" style={{ top: `${focalY}%`, background: 'rgba(255,255,255,0.55)' }} />
                <div className="absolute pointer-events-none" style={{ left: `${focalX}%`, top: `${focalY}%`, transform: 'translate(-50%, -50%)' }}>
                  <div className="rounded-full" style={{ width: 30, height: 30, border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,0.35), 0 2px 10px rgba(0,0,0,0.4)', background: 'rgba(196,164,124,0.35)' }} />
                </div>
              </div>
            </div>
            <p className="text-[11.5px] leading-snug" style={{ color: 'var(--text-muted)' }}>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Fokuspunkt:</span> Klick oder zieh auf das Wichtigste im Bild, z.B. die Gesichter. Dieser Punkt bleibt auf jedem Bildschirm sichtbar.
            </p>
          </div>

          {/* Live previews */}
          <div className="p-4 flex flex-col gap-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: 'var(--text-muted)' }}>So sehen es deine Kunden</p>
            <div className="flex items-end gap-3">
              <div className="flex-1 min-w-0">
                <div className="rounded-lg overflow-hidden" style={{ aspectRatio: '16 / 10', background: '#121211', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="w-full h-full object-cover" style={{ objectPosition: pos }} />
                </div>
                <p className="flex items-center gap-1 mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}><Monitor className="w-3 h-3" />Computer</p>
              </div>
              <div style={{ width: '30%' }}>
                <div className="rounded-lg overflow-hidden" style={{ aspectRatio: '9 / 19', background: '#121211', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="w-full h-full object-cover" style={{ objectPosition: pos }} />
                </div>
                <p className="flex items-center gap-1 mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}><Smartphone className="w-3 h-3" />Handy</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
