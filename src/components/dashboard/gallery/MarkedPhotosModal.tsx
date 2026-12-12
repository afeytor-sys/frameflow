'use client'

import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight, Download, Loader2, List, Copy, Check, Heart, EyeOff, LayoutGrid } from 'lucide-react'
import { getPhotoUrl } from '@/lib/utils'

export interface MarkedPhoto {
  id: string
  storage_url: string
  thumbnail_url: string | null
  filename: string
  media_type?: 'image' | 'video'
}

interface Props {
  kind: 'favorites' | 'private'
  title: string
  subtitle?: string
  photos: MarkedPhoto[]
  /** Index to open in single-photo view; null opens the grid. */
  initialIndex: number | null
  onClose: () => void
  onDownloadZip: () => void
  downloadingZip: boolean
  zipProgress: number
  onDownloadList: () => void
  /** Only for private photos: lets the photographer unmark a photo. */
  onUnmark?: (photoId: string) => void
}

export default function MarkedPhotosModal({
  kind, title, subtitle, photos, initialIndex, onClose,
  onDownloadZip, downloadingZip, zipProgress, onDownloadList, onUnmark,
}: Props) {
  const [index, setIndex] = useState<number | null>(initialIndex)
  const [copied, setCopied] = useState(false)
  const accent = kind === 'favorites' ? '#EF4444' : '#8B5CF6'
  const Icon = kind === 'favorites' ? Heart : EyeOff

  // Keep the open index valid when a photo is unmarked
  useEffect(() => {
    if (photos.length === 0) onClose()
  }, [photos.length, onClose])

  const prev = useCallback(() => setIndex(i => (i === null ? i : (i - 1 + photos.length) % photos.length)), [photos.length])
  const next = useCallback(() => setIndex(i => (i === null ? i : (i + 1) % photos.length)), [photos.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (index !== null) setIndex(null); else onClose() }
      else if (index !== null && e.key === 'ArrowLeft') prev()
      else if (index !== null && e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow }
  }, [index, onClose, prev, next])

  const copyNames = async () => {
    try {
      await navigator.clipboard.writeText(photos.map(p => p.filename).join(', '))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard blocked */ }
  }

  if (typeof document === 'undefined') return null
  const safeIndex = index !== null && photos.length ? Math.min(index, photos.length - 1) : null
  const current = safeIndex !== null ? photos[safeIndex] : null

  return createPortal(
    <div className="fixed inset-0 z-[300] flex flex-col" style={{ background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(6px)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <Icon className="w-4 h-4 flex-shrink-0" style={{ color: accent, fill: kind === 'favorites' ? accent : 'none' }} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-white truncate">{title}</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: `${accent}33`, color: accent }}>{photos.length}</span>
          </div>
          {subtitle && <p className="text-[11px] text-white/50 truncate hidden sm:block">{subtitle}</p>}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {current && (
            <button
              onClick={() => setIndex(null)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded-lg text-white/85 hover:bg-white/10"
            >
              <LayoutGrid className="w-3.5 h-3.5" /><span className="hidden sm:inline">Alle</span>
            </button>
          )}
          <button
            onClick={copyNames}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded-lg text-white/85 hover:bg-white/10"
            title="Dateinamen kopieren (z. B. für den Lightroom-Filter)"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{copied ? 'Kopiert' : 'Dateinamen kopieren'}</span>
          </button>
          <button
            onClick={onDownloadList}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded-lg text-white/85 hover:bg-white/10"
          >
            <List className="w-3.5 h-3.5" /><span className="hidden md:inline">Liste</span>
          </button>
          <button
            onClick={onDownloadZip}
            disabled={downloadingZip}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold rounded-lg bg-white text-black disabled:opacity-60"
          >
            {downloadingZip
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />{zipProgress > 0 ? `${zipProgress}%` : '...'}</>
              : <><Download className="w-3.5 h-3.5" />ZIP</>}
          </button>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10" aria-label="Schließen">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {current ? (
        /* Single photo view */
        <div className="relative flex-1 min-h-0 flex items-center justify-center px-12 sm:px-20 py-4">
          {current.media_type === 'video' ? (
            <video key={current.id} src={current.storage_url} controls className="max-w-full max-h-full rounded-md" />
          ) : (
            <img
              key={current.id}
              src={getPhotoUrl(current.storage_url, 2000, 82, 'contain')}
              alt={current.filename}
              className="max-w-full max-h-full object-contain rounded-md select-none"
              draggable={false}
            />
          )}
          {photos.length > 1 && (
            <>
              <button onClick={prev} className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Vorheriges Foto">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button onClick={next} className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Nächstes Foto">
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 px-3 py-1.5 rounded-full text-[12px] text-white/85" style={{ background: 'rgba(0,0,0,0.55)' }}>
            <span className="font-medium">{current.filename}</span>
            <span className="text-white/45">{safeIndex! + 1} / {photos.length}</span>
            {onUnmark && (
              <button onClick={() => onUnmark(current.id)} className="text-white/70 hover:text-white underline underline-offset-2">
                Nicht mehr privat
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Grid view */
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5">
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
            {photos.map((photo, i) => (
              <div key={photo.id} className="group">
                <button
                  onClick={() => setIndex(i)}
                  className="relative block w-full aspect-square rounded-lg overflow-hidden bg-white/5 focus:outline-none focus:ring-2"
                  style={{ ['--tw-ring-color' as string]: accent }}
                >
                  <img
                    src={getPhotoUrl(photo.thumbnail_url || photo.storage_url, 400, 75, 'cover')}
                    alt={photo.filename}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                </button>
                <div className="flex items-center gap-1 mt-1.5">
                  <span className="text-[11px] text-white/55 truncate flex-1" title={photo.filename}>{photo.filename}</span>
                  {onUnmark && (
                    <button
                      onClick={() => onUnmark(photo.id)}
                      className="opacity-0 group-hover:opacity-100 text-[10px] text-white/60 hover:text-white flex-shrink-0"
                      title="Nicht mehr privat"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
