'use client'

import { useState, useCallback, useEffect, useRef, useMemo, memo } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Heart, Download, X, ChevronLeft, ChevronRight,
  ZoomIn, Loader2, Play, Pause, Maximize2,
  LayoutGrid, Columns2, AlignJustify, SlidersHorizontal, EyeOff,
  Pencil, Trash2, Plus, Check, ShoppingBag,
} from 'lucide-react'
import { cn, getPhotoUrl } from '@/lib/utils'
import toast from 'react-hot-toast'
import PhotoComments from './PhotoComments'
import type { GalleryTheme, SpacingDensity } from '@/lib/galleryThemes'
import { getSpacingGap } from '@/lib/galleryThemes'
import SaleCart, { SaleBadge, type SaleConfig } from './SaleCart'
import { formatEuro } from '@/lib/gallerySales'

type PhotoTag = 'green' | 'yellow' | 'red' | null
type GalleryLayout = 'masonry' | 'grid' | 'columns'

interface Section {
  id: string
  title: string
  display_order: number
}

interface Photo {
  id: string
  storage_url: string
  thumbnail_url: string | null
  filename: string
  is_favorite: boolean
  is_private?: boolean
  display_order: number
  tag?: PhotoTag
  section_id?: string | null
  media_type?: 'image' | 'video'
  /** For sale and not paid yet: storage_url is the watermarked copy */
  locked?: boolean
}

interface Props {
  galleryId: string
  projectId: string | null
  galleryTitle: string
  clientName: string
  clientEmail?: string
  initialPhotos: Photo[]
  initialSections?: Section[]
  downloadEnabled: boolean
  /** false hides "Alle Fotos herunterladen"; single downloads stay on. */
  zipDownloadEnabled?: boolean
  commentsEnabled: boolean
  showWatermark: boolean
  token: string
  theme?: GalleryTheme
  photoCount?: number
  /** Public gallery mode: hides favorites, comments, tags */
  isPublic?: boolean
  /** Kunden-PW access: can mark photos as private (hidden from Gäste) */
  canMarkPrivate?: boolean
  /** Whether color tags are enabled for this gallery (controlled by photographer) */
  tagsEnabled?: boolean
  /** Grid gap density */
  spacingDensity?: SpacingDensity
  /** Prices for photos the photographer sells in this gallery */
  sale?: SaleConfig | null
}

// ── Notify photographer helper ───────────────────────────────────────────────
async function notifyPhotographer(
  galleryId: string,
  type: 'photo_downloaded' | 'gallery_downloaded' | 'favorite_marked',
  clientName: string,
  photoName?: string
) {
  try {
    await fetch(`/api/galleries/${galleryId}/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, clientName, photoName }),
    })
  } catch {
    // silent — never block the user action
  }
}

const TAG_CONFIG = {
  green:  { label: 'Auswahl',    bg: '#22C55E', ring: '#16A34A' },
  yellow: { label: 'Vielleicht', bg: '#EAB308', ring: '#CA8A04' },
  red:    { label: 'Ablehnen',   bg: '#EF4444', ring: '#DC2626' },
}

const LAYOUT_OPTIONS: { key: GalleryLayout; icon: React.ElementType; label: string }[] = [
  { key: 'masonry',  icon: LayoutGrid,    label: 'Masonry' },
  { key: 'grid',     icon: AlignJustify,  label: 'Raster' },
  { key: 'columns',  icon: Columns2,      label: 'Spalten' },
]

// Thumbnail fetch widths: each step roughly matches the column width × DPR (retina).
// Size 3 default (3 columns on a ~1400px screen): ~460px CSS × 2 DPR → 1000px.
const THUMB_WIDTHS: Record<number, number> = { 1: 500, 2: 720, 3: 1000, 4: 1300, 5: 1800 }

// Columns per image size, for [phone, tablet, desktop] widths of the gallery.
// Bigger than before: the default shows 3 large photos per row on desktop.
const COLUMN_COUNTS: Record<number, [number, number, number]> = {
  1: [2, 4, 6],
  2: [2, 3, 4],
  3: [1, 2, 3],
  4: [1, 2, 2],
  5: [1, 1, 1],
}
function columnCount(size: number, width: number, fixed?: [number, number, number]): number {
  const counts = fixed ?? COLUMN_COUNTS[size] ?? COLUMN_COUNTS[3]
  return width < 600 ? counts[0] : width < 1000 ? counts[1] : counts[2]
}

// Width ÷ height of each photo once it has loaded, kept across re-renders and
// layout switches so a photo never jumps back to the placeholder shape.
const photoRatios = new Map<string, number>()

// Per-size WebP quality. Sizes 1-2 are tiny on screen; 3 is the calibrated default;
// 4-5 serve larger images where users expect more detail so we stay at 80.
const THUMB_QUALITIES: Record<number, number> = { 1: 78, 2: 78, 3: 82, 4: 80, 5: 80 }

// ── Image URL helpers ────────────────────────────────────────────────
// Always use storage_url — thumbnail_url equals storage_url anyway (no
// separate thumbnail generation). getPhotoUrl applies Cloudflare Image
// Resizing for photos.fotonizer.com URLs, delivering WebP at the right size.
// width + quality are driven by the imageSize slider.
function getThumbnailUrl(photo: Photo, width = 650, quality = 82): string {
  return getPhotoUrl(photo.storage_url, width, quality, 'cover', 1)
}

function getLightboxUrl(photo: Photo): string {
  return getPhotoUrl(photo.storage_url, 2400, 90, 'contain', 1)
}

// ── PhotoCard props (defined outside GalleryViewer so React never
//    treats it as a new component type across re-renders) ────────
interface PhotoCardProps {
  photo: Photo
  index: number
  className?: string
  /** 'contain' shows the whole photo inside the cell (no cropping). */
  fit?: 'cover' | 'contain'
  thumbWidth: number
  thumbQuality: number
  showTagMenu: string | null
  tagsEnabled: boolean
  downloadEnabled: boolean
  canMarkPrivate: boolean
  onLightbox: (index: number) => void
  onToggleFavorite: (photoId: string) => void
  onSetTag: (photoId: string, tag: PhotoTag) => void
  onDownload: (photo: Photo) => void
  onTogglePrivate: (photoId: string) => void
  onToggleTagMenu: (id: string | null) => void
  inCart: boolean
  salePriceCents: number | null
  saleFreeMode: boolean
  onToggleCart: (photoId: string) => void
}

const PhotoCard = memo(function PhotoCard({
  photo, index, className, fit = 'cover',
  thumbWidth, thumbQuality, showTagMenu,
  tagsEnabled, downloadEnabled, canMarkPrivate,
  onLightbox, onToggleFavorite, onSetTag, onDownload, onTogglePrivate, onToggleTagMenu,
  inCart, salePriceCents, saleFreeMode, onToggleCart,
}: PhotoCardProps) {
  return (
    <div
      className={cn('relative group cursor-pointer overflow-hidden rounded-sm photo-card-hover photo-appear', className)}
      style={{ animationDelay: `${Math.min(index % 24, 12) * 30}ms` }}
      onClick={() => onLightbox(index)}
    >
      {photo.media_type === 'video' ? (
        <>
          <video
            src={photo.storage_url}
            className="w-full h-full object-cover"
            preload="metadata"
            muted
            playsInline
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
          </div>
        </>
      ) : (
        <LazyImage
          src={getThumbnailUrl(photo, thumbWidth, thumbQuality)}
          alt={photo.filename}
          className="w-full h-full photo-img-hover"
          fit={fit}
          priority={index < 8}
        />
      )}
      <div className="absolute inset-0" />
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
        <div className="w-14 h-14 rounded-full bg-white/18 backdrop-blur-sm flex items-center justify-center scale-90 group-hover:scale-100 transition-transform duration-300">
          {photo.media_type === 'video'
            ? <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            : <ZoomIn className="w-6 h-6 text-white" />}
        </div>
      </div>
      <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => onToggleFavorite(photo.id)}
          className={cn('w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg', photo.is_favorite ? 'bg-rose-500 text-white' : 'bg-black/50 backdrop-blur-sm text-white/80 hover:text-rose-400')}
        >
          <Heart className={cn('w-5 h-5', photo.is_favorite && 'fill-white')} style={{ width: 20, height: 20 }} />
        </button>
        {tagsEnabled && (
          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); onToggleTagMenu(showTagMenu === photo.id ? null : photo.id) }}
              className={cn('w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg', photo.tag ? 'opacity-100' : 'bg-black/50 backdrop-blur-sm text-white/80 hover:text-white')}
              style={photo.tag ? { background: TAG_CONFIG[photo.tag].bg } : {}}
            >
              <span className="text-[13px] font-bold text-white">●</span>
            </button>
            {showTagMenu === photo.id && (
              <div className="absolute right-0 top-full mt-1 rounded-xl overflow-hidden z-30 min-w-[130px]" style={{ background: '#1A1A18', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }} onClick={(e) => e.stopPropagation()}>
                {(Object.entries(TAG_CONFIG) as Array<[keyof typeof TAG_CONFIG, typeof TAG_CONFIG[keyof typeof TAG_CONFIG]]>).map(([tag, cfg]) => (
                  <button key={tag} onClick={() => onSetTag(photo.id, tag)} className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 text-[12px] font-medium transition-colors', photo.tag === tag ? 'text-white bg-white/8' : 'text-white/60 hover:text-white hover:bg-white/5')}>
                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cfg.bg }} />
                    {cfg.label}
                    {photo.tag === tag && <span className="ml-auto text-white/40">✓</span>}
                  </button>
                ))}
                {photo.tag && (
                  <button onClick={() => onSetTag(photo.id, photo.tag ?? null)} className="w-full flex items-center gap-2.5 px-3 py-2 text-[11px] text-white/30 hover:text-white/60 transition-colors border-t border-white/5">
                    Tag entfernen
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {downloadEnabled && !photo.locked && (
          <button onClick={() => onDownload(photo)} className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-white/20 hover:text-white transition-all shadow-lg">
            <Download style={{ width: 20, height: 20 }} />
          </button>
        )}
        {canMarkPrivate && (
          <button
            onClick={(e) => { e.stopPropagation(); onTogglePrivate(photo.id) }}
            title={photo.is_private ? 'Privat (nur Kunden-PW) — klicken zum Aufheben' : 'Als privat markieren (für Gäste verbergen)'}
            className={cn('w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg', photo.is_private ? 'bg-violet-600 text-white' : 'bg-black/50 backdrop-blur-sm text-white/60 hover:text-violet-300')}
          >
            <EyeOff style={{ width: 18, height: 18 }} />
          </button>
        )}
      </div>
      {photo.locked && (
        <div className="absolute bottom-2 left-2 z-10">
          <SaleBadge inCart={inCart} priceCents={salePriceCents} freeMode={saleFreeMode} onToggle={() => onToggleCart(photo.id)} />
        </div>
      )}
      <div className="absolute top-2 left-2 flex items-center gap-1">
        {photo.is_favorite && <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 drop-shadow-lg" />}
        {tagsEnabled && photo.tag && <span className="w-3 h-3 rounded-full border border-black/20 drop-shadow-lg" style={{ background: TAG_CONFIG[photo.tag].bg }} />}
        {photo.is_private && canMarkPrivate && (
          <span className="flex items-center justify-center w-4 h-4 rounded-full bg-violet-600/80 drop-shadow-lg">
            <EyeOff className="w-2.5 h-2.5 text-white" />
          </span>
        )}
      </div>
    </div>
  )
}, (prev, next) =>
  prev.photo.id === next.photo.id &&
  prev.photo.is_favorite === next.photo.is_favorite &&
  prev.photo.tag === next.photo.tag &&
  prev.photo.is_private === next.photo.is_private &&
  prev.photo.locked === next.photo.locked &&
  prev.inCart === next.inCart &&
  prev.salePriceCents === next.salePriceCents &&
  prev.saleFreeMode === next.saleFreeMode &&
  prev.index === next.index &&
  prev.thumbWidth === next.thumbWidth &&
  prev.thumbQuality === next.thumbQuality &&
  // Only re-render if THIS card's open/closed state actually changed,
  // not whenever any other card's tag menu opens.
  (prev.showTagMenu === prev.photo.id) === (next.showTagMenu === next.photo.id) &&
  prev.tagsEnabled === next.tagsEnabled &&
  prev.downloadEnabled === next.downloadEnabled &&
  prev.canMarkPrivate === next.canMarkPrivate
)

// ── Lazy image component with skeleton ──────────────────────────────
// Uses native <img> to avoid Next.js Image fill/height constraints in masonry
function LazyImage({
  src, alt, className, onLoad, priority = false, fit = 'cover',
}: {
  src: string; fallbackSrc?: string; alt: string; className?: string; onLoad?: () => void; priority?: boolean; fit?: 'cover' | 'contain'
}) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className={cn('relative w-full h-full', !loaded && 'photo-ph', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={cn('w-full h-full img-reveal', fit === 'contain' ? 'object-contain' : 'object-cover', loaded && 'is-loaded')}
        // A cached image can finish before React attaches onLoad
        ref={el => { if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true) }}
        onLoad={() => { setLoaded(true); onLoad?.() }}
      />
    </div>
  )
}

// ── MasonryCard ─────────────────────────────────────────────────────────────
// Shows the photo uncropped in its own proportions. Until it has loaded it
// holds a 3:2 placeholder; then the card takes the photo's real ratio, so the
// photo is never cut and the column has no gaps, at any window size.

interface MasonryCardProps {
  photo: Photo
  index: number
  thumbWidth: number
  thumbQuality: number
  showTagMenu: string | null
  tagsEnabled: boolean
  downloadEnabled: boolean
  canMarkPrivate: boolean
  onLightbox: (index: number) => void
  onToggleFavorite: (photoId: string) => void
  onSetTag: (photoId: string, tag: PhotoTag) => void
  onDownload: (photo: Photo) => void
  onTogglePrivate: (photoId: string) => void
  onToggleTagMenu: (id: string | null) => void
  inCart: boolean
  salePriceCents: number | null
  saleFreeMode: boolean
  onToggleCart: (photoId: string) => void
}

const MasonryCard = memo(function MasonryCard({
  photo, index,
  thumbWidth, thumbQuality, showTagMenu,
  tagsEnabled, downloadEnabled, canMarkPrivate,
  onLightbox, onToggleFavorite, onSetTag, onDownload, onTogglePrivate, onToggleTagMenu,
  inCart, salePriceCents, saleFreeMode, onToggleCart,
}: MasonryCardProps) {
  const [ratio, setRatio] = useState<number | null>(() => photoRatios.get(photo.id) ?? null)
  const [loaded, setLoaded] = useState(false)
  const measure = (img: HTMLImageElement) => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const r = img.naturalWidth / img.naturalHeight
      photoRatios.set(photo.id, r)
      setRatio(r)
    }
    setLoaded(true)
  }

  return (
    <div
      className={cn('relative group cursor-pointer overflow-hidden rounded-sm photo-card-hover', !loaded && 'photo-ph')}
      style={{ aspectRatio: photo.media_type === 'video' ? undefined : String(ratio ?? 1.5) }}
      onClick={() => onLightbox(index)}
    >
      {photo.media_type === 'video' ? (
        <>
          <video
            src={photo.storage_url}
            className="w-full h-auto block"
            preload="metadata"
            muted
            playsInline
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
          </div>
        </>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={getThumbnailUrl(photo, thumbWidth, thumbQuality)}
          alt={photo.filename}
          loading={index < 8 ? 'eager' : 'lazy'}
          decoding="async"
          className={cn('w-full h-full object-cover block photo-img-hover img-reveal', loaded && 'is-loaded')}
          // A cached image can finish before React attaches onLoad
          ref={el => { if (el?.complete && el.naturalWidth > 0 && !loaded) measure(el) }}
          onLoad={e => measure(e.currentTarget)}
        />
      )}
      <div className="absolute inset-0" />
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
        <div className="w-14 h-14 rounded-full bg-white/18 backdrop-blur-sm flex items-center justify-center scale-90 group-hover:scale-100 transition-transform duration-300">
          {photo.media_type === 'video'
            ? <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            : <ZoomIn className="w-6 h-6 text-white" />}
        </div>
      </div>
      <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200" onClick={e => e.stopPropagation()}>
        <button
          onClick={() => onToggleFavorite(photo.id)}
          className={cn('w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg', photo.is_favorite ? 'bg-rose-500 text-white' : 'bg-black/50 backdrop-blur-sm text-white/80 hover:text-rose-400')}
        >
          <Heart className={cn('w-5 h-5', photo.is_favorite && 'fill-white')} style={{ width: 20, height: 20 }} />
        </button>
        {tagsEnabled && (
          <div className="relative">
            <button
              onClick={e => { e.stopPropagation(); onToggleTagMenu(showTagMenu === photo.id ? null : photo.id) }}
              className={cn('w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg', photo.tag ? 'opacity-100' : 'bg-black/50 backdrop-blur-sm text-white/80 hover:text-white')}
              style={photo.tag ? { background: TAG_CONFIG[photo.tag].bg } : {}}
            >
              <span className="text-[13px] font-bold text-white">●</span>
            </button>
            {showTagMenu === photo.id && (
              <div className="absolute right-0 top-full mt-1 rounded-xl overflow-hidden z-30 min-w-[130px]" style={{ background: '#1A1A18', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
                {(Object.entries(TAG_CONFIG) as Array<[keyof typeof TAG_CONFIG, typeof TAG_CONFIG[keyof typeof TAG_CONFIG]]>).map(([tag, cfg]) => (
                  <button key={tag} onClick={() => onSetTag(photo.id, tag)} className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 text-[12px] font-medium transition-colors', photo.tag === tag ? 'text-white bg-white/8' : 'text-white/60 hover:text-white hover:bg-white/5')}>
                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cfg.bg }} />
                    {cfg.label}
                    {photo.tag === tag && <span className="ml-auto text-white/40">✓</span>}
                  </button>
                ))}
                {photo.tag && (
                  <button onClick={() => onSetTag(photo.id, photo.tag ?? null)} className="w-full flex items-center gap-2.5 px-3 py-2 text-[11px] text-white/30 hover:text-white/60 transition-colors border-t border-white/5">
                    Tag entfernen
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {downloadEnabled && !photo.locked && (
          <button onClick={() => onDownload(photo)} className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-white/20 hover:text-white transition-all shadow-lg">
            <Download style={{ width: 20, height: 20 }} />
          </button>
        )}
        {canMarkPrivate && (
          <button
            onClick={e => { e.stopPropagation(); onTogglePrivate(photo.id) }}
            title={photo.is_private ? 'Privat (nur Kunden-PW) — klicken zum Aufheben' : 'Als privat markieren (für Gäste verbergen)'}
            className={cn('w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg', photo.is_private ? 'bg-violet-600 text-white' : 'bg-black/50 backdrop-blur-sm text-white/60 hover:text-violet-300')}
          >
            <EyeOff style={{ width: 18, height: 18 }} />
          </button>
        )}
      </div>
      {photo.locked && (
        <div className="absolute bottom-2 left-2 z-10">
          <SaleBadge inCart={inCart} priceCents={salePriceCents} freeMode={saleFreeMode} onToggle={() => onToggleCart(photo.id)} />
        </div>
      )}
      <div className="absolute top-2 left-2 flex items-center gap-1">
        {photo.is_favorite && <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 drop-shadow-lg" />}
        {tagsEnabled && photo.tag && <span className="w-3 h-3 rounded-full border border-black/20 drop-shadow-lg" style={{ background: TAG_CONFIG[photo.tag].bg }} />}
        {photo.is_private && canMarkPrivate && (
          <span className="flex items-center justify-center w-4 h-4 rounded-full bg-violet-600/80 drop-shadow-lg">
            <EyeOff className="w-2.5 h-2.5 text-white" />
          </span>
        )}
      </div>
    </div>
  )
}, (prev, next) =>
  prev.photo.id === next.photo.id &&
  prev.photo.is_favorite === next.photo.is_favorite &&
  prev.photo.tag === next.photo.tag &&
  prev.photo.is_private === next.photo.is_private &&
  prev.photo.locked === next.photo.locked &&
  prev.inCart === next.inCart &&
  prev.salePriceCents === next.salePriceCents &&
  prev.saleFreeMode === next.saleFreeMode &&
  prev.index === next.index &&
  prev.thumbWidth === next.thumbWidth &&
  prev.thumbQuality === next.thumbQuality &&
  (prev.showTagMenu === prev.photo.id) === (next.showTagMenu === next.photo.id) &&
  prev.tagsEnabled === next.tagsEnabled &&
  prev.downloadEnabled === next.downloadEnabled &&
  prev.canMarkPrivate === next.canMarkPrivate
)

export default function GalleryViewer({
  galleryId,
  projectId,
  galleryTitle,
  clientName,
  clientEmail,
  initialPhotos,
  initialSections = [],
  downloadEnabled,
  zipDownloadEnabled = true,
  commentsEnabled,
  token,
  theme,
  photoCount,
  isPublic = false,
  canMarkPrivate = false,
  tagsEnabled = true,
  spacingDensity,
  sale = null,
}: Props) {
  const gap = getSpacingGap(spacingDensity)
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos)

  // ── Photos for sale: cart (kept per gallery in localStorage) ─────
  const lockedIds = useMemo(() => photos.filter(p => p.locked).map(p => p.id), [photos])
  const freeRemaining = sale?.freeRemaining ?? 0
  const saleActive = !!sale && lockedIds.length > 0 && ((sale.pricePerPhotoCents ?? 0) > 0 || (sale.bundlePriceCents ?? 0) > 0 || freeRemaining > 0)
  const cartKey = `fotonizer_cart_${galleryId}`
  const [cart, setCart] = useState<string[]>([])
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(cartKey) || '[]')
      if (Array.isArray(saved)) setCart(saved.filter((id: unknown) => typeof id === 'string' && lockedIds.includes(id)))
    } catch { /* ignore */ }
  }, [cartKey, lockedIds])
  const cartSet = useMemo(() => new Set(cart), [cart])
  // While included photos are left, the next photo added costs nothing
  const salePriceCents = cart.length < freeRemaining ? 0 : (sale?.pricePerPhotoCents ?? null)
  const saleFreeMode = freeRemaining > 0
  const [cartOpen, setCartOpen] = useState(false)
  const cartFreeUsed = Math.min(cart.length, freeRemaining)
  const cartExtra = cart.length - cartFreeUsed
  const updateCart = useCallback((next: string[] | ((cur: string[]) => string[])) => {
    setCart(cur => {
      const value = typeof next === 'function' ? next(cur) : next
      try { localStorage.setItem(cartKey, JSON.stringify(value)) } catch { /* ignore */ }
      return value
    })
  }, [cartKey])
  // Watermarked previews (photos not paid yet) can't be saved with a right
  // click, by dragging them out or with a long press on phones. Their files
  // live under …/preview/ in storage, which also covers resized CDN URLs.
  const hasLocked = lockedIds.length > 0
  useEffect(() => {
    if (!hasLocked) return
    const block = (e: Event) => {
      const t = e.target as HTMLElement | null
      if (t instanceof HTMLImageElement && t.src.includes('/preview/')) e.preventDefault()
    }
    document.addEventListener('contextmenu', block)
    document.addEventListener('dragstart', block)
    return () => {
      document.removeEventListener('contextmenu', block)
      document.removeEventListener('dragstart', block)
    }
  }, [hasLocked])

  const handleToggleCart = useCallback((id: string) => {
    updateCart(cur => cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id])
  }, [updateCart])
  // Always-current ref so useCallbacks don't need [photos] as a dep
  const photosRef = useRef<Photo[]>(photos)
  photosRef.current = photos

  // ── Sets / sections state ────────────────────────────────────────
  const [sections, setSections]             = useState<Section[]>(initialSections)
  const [activeSection, setActiveSection]   = useState<string | null>(null)
  // Inline create
  const [addingSet, setAddingSet]           = useState(false)
  const [newSetTitle, setNewSetTitle]       = useState('')
  // Inline rename
  const [renamingId, setRenamingId]         = useState<string | null>(null)
  const [renameTitle, setRenameTitle]       = useState('')
  const newSetInputRef                      = useRef<HTMLInputElement>(null)
  const renameInputRef                      = useRef<HTMLInputElement>(null)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [lightboxLoaded, setLightboxLoaded] = useState(false)
  // ── Download (email-based async) ────────────────────────────────
  type DlState = 'idle' | 'asking-email' | 'submitting' | 'preparing' | 'sent' | 'error'
  const [dlState, setDlState]   = useState<DlState>('idle')
  const [dlEmail, setDlEmail]   = useState('')
  const [dlError, setDlError]   = useState<string | null>(null)
  const [dlToken, setDlToken]   = useState<string | null>(null)
  const [dlJobId, setDlJobId]   = useState<string | null>(null)
  const dlPollRef               = useRef<ReturnType<typeof setInterval> | null>(null)
  // ── Single photo email gate ──────────────────────────────────────
  const [photoEmailModal, setPhotoEmailModal] = useState<Photo | null>(null)
  const [photoEmailInput, setPhotoEmailInput] = useState('')
  const [photoEmailSubmitting, setPhotoEmailSubmitting] = useState(false)
  const [filterTag, setFilterTag] = useState<PhotoTag | 'favorite' | null>(null)
  const [showTagMenu, setShowTagMenu] = useState<string | null>(null)
  const [showTagFilters, setShowTagFilters] = useState(false)

  // ── Progressive loading ──────────────────────────────────────────
  const INITIAL_LIMIT = 50
  const [visibleCount, setVisibleCount] = useState(INITIAL_LIMIT)

  // Layout & size controls
  const [layout, setLayout] = useState<GalleryLayout>('masonry')
  const [imageSize, setImageSize] = useState(3)
  const [showControls, setShowControls] = useState(false)
  // Sort order
  type SortOrder = 'manual' | 'name-asc' | 'name-desc'
  const [sortOrder, setSortOrder] = useState<SortOrder>('name-asc')

  // Presentation mode
  const [presentMode, setPresentMode] = useState(false)
  const [presentIndex, setPresentIndex] = useState(0)
  const [presentPlaying, setPresentPlaying] = useState(true)
  const [presentLoaded, setPresentLoaded] = useState(false)
  const presentTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const SLIDE_DURATION = 4000

  // Favorite list name modal
  const [showFavoriteNameModal, setShowFavoriteNameModal] = useState(false)
  const [favoriteListName, setFavoriteListName] = useState<string | null>(null)
  const [favoriteNameInput, setFavoriteNameInput] = useState('')
  const [savingFavoriteName, setSavingFavoriteName] = useState(false)
  // Track if we've already asked for a name this session
  const hasAskedForNameRef = useRef(false)

  // Swipe + auto-hide controls
  const touchStartX    = useRef<number>(0)
  const justSwiped     = useRef(false)
  const hideTimer      = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isMobile, setIsMobile]           = useState(false)
  const [hideControls, setHideControls]   = useState(false)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const supabase = useMemo(() => createClient(), [])

  // The page itself can come from the CDN cache (up to a minute old), so the
  // marks clients change here are re-read when the gallery opens: favorites
  // and tags are never shown stale after a reload, and a photo just marked
  // private disappears for guests straight away.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const fresh = new Map<string, { is_favorite: boolean | null; tag: PhotoTag; is_private: boolean | null }>()
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from('photos')
          .select('id, is_favorite, tag, is_private')
          .eq('gallery_id', galleryId)
          .range(from, from + 999)
        if (error || !data) return
        for (const r of data) fresh.set(r.id, r)
        if (data.length < 1000) break
      }
      if (cancelled || fresh.size === 0) return
      setPhotos(prev => prev
        .filter(p => canMarkPrivate || !fresh.get(p.id)?.is_private)
        .map(p => {
          const f = fresh.get(p.id)
          return f ? { ...p, is_favorite: !!f.is_favorite, tag: f.tag ?? null, is_private: !!f.is_private } : p
        }))
    })()
    return () => { cancelled = true }
  }, [galleryId, canMarkPrivate, supabase])

  // ── Track gallery view on mount ──────────────────────────────────
  useEffect(() => {
    // Increment view count (fire & forget)
    void supabase.rpc('increment_view_count', { gallery_id: galleryId })
    // Notify photographer of gallery view (fire & forget, only for client portal not public)
    if (!isPublic) {
      fetch(`/api/galleries/${galleryId}/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'gallery_viewed', clientName }),
      }).catch(() => {})
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [galleryId])

  // Load existing favorite list name from gallery
  useEffect(() => {
    supabase
      .from('galleries')
      .select('favorite_list_name')
      .eq('id', galleryId)
      .single()
      .then(({ data }) => {
        if (data?.favorite_list_name) {
          setFavoriteListName(data.favorite_list_name)
          hasAskedForNameRef.current = true
        }
      })
  }, [galleryId])

  // ── All O(n) computations wrapped in useMemo ─────────────────────
  // Without memo these run on EVERY state change (hover, lightbox open, etc.)
  const favoriteCount = useMemo(
    () => photos.filter((p) => p.is_favorite).length,
    [photos]
  )

  const tagCounts = useMemo(() => ({
    green:  photos.filter((p) => p.tag === 'green').length,
    yellow: photos.filter((p) => p.tag === 'yellow').length,
    red:    photos.filter((p) => p.tag === 'red').length,
  }), [photos])

  const filteredPhotos = useMemo(() => {
    const base = activeSection
      ? photos.filter(p => p.section_id === activeSection)
      : photos
    const filtered = filterTag === 'favorite'
      ? base.filter((p) => p.is_favorite)
      : filterTag
      ? base.filter((p) => p.tag === filterTag)
      : base
    return sortOrder === 'manual'
      ? filtered
      : [...filtered].sort((a, b) => {
          const cmp = a.filename.localeCompare(b.filename, undefined, { numeric: true, sensitivity: 'base' })
          return sortOrder === 'name-asc' ? cmp : -cmp
        })
  }, [photos, activeSection, filterTag, sortOrder])

  // ── Progressive loading: slice is also memoized ──────────────────
  const visiblePhotos = useMemo(
    () => filteredPhotos.slice(0, visibleCount),
    [filteredPhotos, visibleCount]
  )

  // ── Section photo counts (replaces per-render photos.filter in section pills) ─
  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of photos) {
      if (p.section_id) counts[p.section_id] = (counts[p.section_id] ?? 0) + 1
    }
    return counts
  }, [photos])

  const currentPhoto = lightboxIndex !== null ? filteredPhotos[lightboxIndex] : null

  // ── Reset visible count when filter or sort changes ─────────────
  useEffect(() => {
    setVisibleCount(INITIAL_LIMIT)
  }, [filterTag, sortOrder])

  // Persist layout preference
  useEffect(() => {
    const saved = localStorage.getItem(`ff-gallery-layout-${galleryId}`)
    if (saved) setLayout(saved as GalleryLayout)
    const savedSize = localStorage.getItem(`ff-gallery-size-${galleryId}`)
    if (savedSize) setImageSize(Number(savedSize))
  }, [galleryId])

  const setLayoutPersist = (l: GalleryLayout) => {
    setLayout(l)
    localStorage.setItem(`ff-gallery-layout-${galleryId}`, l)
  }
  const setSizePersist = (s: number) => {
    setImageSize(s)
    localStorage.setItem(`ff-gallery-size-${galleryId}`, String(s))
  }

  // Raster: equal square cells, the whole photo shown inside each (no cropping)
  const gridCols = {
    1: 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6',
    2: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-5',
    3: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    5: 'grid-cols-1 sm:grid-cols-2',
  }[imageSize] || 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'

  const thumbWidth = THUMB_WIDTHS[imageSize] ?? 1000
  const thumbQuality = THUMB_QUALITIES[imageSize] ?? 82

  // Width of the photo area, so the number of columns follows the window
  const gridRef = useRef<HTMLDivElement>(null)
  const [gridWidth, setGridWidth] = useState(1200)
  useEffect(() => {
    const el = gridRef.current
    if (!el) return
    setGridWidth(el.clientWidth)
    const ro = new ResizeObserver(entries => setGridWidth(entries[0].contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [layout, filteredPhotos.length === 0])

  // ── Keyboard navigation ──────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (lightboxIndex !== null) {
        if (e.key === 'ArrowLeft') prevPhoto()
        if (e.key === 'ArrowRight') nextPhoto()
        if (e.key === 'Escape') closeLightbox()
      }
      if (presentMode) {
        if (e.key === 'ArrowLeft') presentPrev()
        if (e.key === 'ArrowRight') presentNext()
        if (e.key === 'Escape') exitPresent()
        if (e.key === ' ') { e.preventDefault(); setPresentPlaying((p) => !p) }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [lightboxIndex, presentMode, presentIndex, filteredPhotos.length])

  // ── Body scroll lock ─────────────────────────────────────────────
  useEffect(() => {
    const locked = lightboxIndex !== null || presentMode || showFavoriteNameModal || photoEmailModal !== null
    document.body.style.overflow = locked ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [lightboxIndex, presentMode, showFavoriteNameModal, photoEmailModal])

  // ── Slideshow auto-advance ───────────────────────────────────────
  useEffect(() => {
    if (!presentMode || !presentPlaying) {
      if (presentTimer.current) clearInterval(presentTimer.current)
      return
    }
    presentTimer.current = setInterval(() => {
      setPresentLoaded(false)
      setPresentIndex((i) => (i + 1) % photos.length)
    }, SLIDE_DURATION)
    return () => { if (presentTimer.current) clearInterval(presentTimer.current) }
  }, [presentMode, presentPlaying, photos.length])

  const presentNext = () => { setPresentLoaded(false); setPresentIndex((i) => (i + 1) % photos.length) }
  const presentPrev = () => { setPresentLoaded(false); setPresentIndex((i) => (i - 1 + photos.length) % photos.length) }
  const exitPresent = () => { setPresentMode(false); setPresentPlaying(true); if (presentTimer.current) clearInterval(presentTimer.current) }
  const startPresent = () => { setPresentIndex(0); setPresentLoaded(false); setPresentPlaying(true); setPresentMode(true) }

  // ── Sets CRUD ────────────────────────────────────────────────────
  const createSection = async () => {
    const title = newSetTitle.trim()
    if (!title) { setAddingSet(false); setNewSetTitle(''); return }
    const display_order = sections.length
    const { data, error } = await supabase
      .from('gallery_sections')
      .insert({ gallery_id: galleryId, title, display_order })
      .select('id, title, display_order')
      .single()
    if (error) { toast.error('Fehler beim Erstellen'); return }
    setSections(prev => [...prev, data as Section])
    setNewSetTitle('')
    setAddingSet(false)
    setActiveSection((data as Section).id)
  }

  const commitRename = async (id: string) => {
    const title = renameTitle.trim()
    if (!title) { setRenamingId(null); return }
    const { error } = await supabase.from('gallery_sections').update({ title }).eq('id', id)
    if (error) { toast.error('Fehler beim Umbenennen'); return }
    setSections(prev => prev.map(s => s.id === id ? { ...s, title } : s))
    setRenamingId(null)
  }

  const deleteSection = async (id: string) => {
    if (!confirm('Set löschen? Fotos bleiben erhalten, werden aber keinem Set zugeordnet.')) return
    const { error } = await supabase.from('gallery_sections').delete().eq('id', id)
    if (error) { toast.error('Fehler beim Löschen'); return }
    // Detach photos locally
    setPhotos(prev => prev.map(p => p.section_id === id ? { ...p, section_id: null } : p))
    setSections(prev => prev.filter(s => s.id !== id))
    if (activeSection === id) setActiveSection(null)
  }

  // ── Auto-focus inline set inputs ─────────────────────────────────
  useEffect(() => { if (addingSet)   setTimeout(() => newSetInputRef.current?.focus(), 30) }, [addingSet])
  useEffect(() => { if (renamingId) setTimeout(() => renameInputRef.current?.select(), 30) }, [renamingId])

  // ── Mobile detection (pointer: coarse = touch device) ────────────
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse), (max-width: 768px)')
    setIsMobile(mq.matches)
    const handler = () => setIsMobile(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // ── Preload the photos next to the open one, so arrows and swipes feel instant
  useEffect(() => {
    if (lightboxIndex === null || filteredPhotos.length < 2) return
    const n = filteredPhotos.length
    for (const i of [(lightboxIndex + 1) % n, (lightboxIndex - 1 + n) % n]) {
      const p = filteredPhotos[i]
      if (p && p.media_type !== 'video') { const img = new Image(); img.src = getLightboxUrl(p) }
    }
  }, [lightboxIndex, filteredPhotos])

  // ── Auto-hide lightbox controls after 3 s of inactivity ──────────
  const resetHideTimer = useCallback(() => {
    setHideControls(false)
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setHideControls(true), 3000)
  }, [])

  useEffect(() => {
    if (lightboxIndex !== null) {
      resetHideTimer()
    } else {
      setHideControls(false)
      if (hideTimer.current) clearTimeout(hideTimer.current)
    }
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current) }
  }, [lightboxIndex, resetHideTimer])

  // ── Save favorite list name ──────────────────────────────────────
  const saveFavoriteListName = async (name: string) => {
    setSavingFavoriteName(true)
    const trimmed = name.trim() || 'Os meus favoritos'
    const { error } = await supabase
      .from('galleries')
      .update({ favorite_list_name: trimmed })
      .eq('id', galleryId)
    if (!error) {
      setFavoriteListName(trimmed)
      hasAskedForNameRef.current = true
    }
    setSavingFavoriteName(false)
    setShowFavoriteNameModal(false)
  }

  // ── Toggle favorite ──────────────────────────────────────────────
  // useCallback with stable deps: reads current photos via photosRef, not closure
  const toggleFavorite = useCallback(async (photoId: string) => {
    const photo = photosRef.current.find((p) => p.id === photoId)
    if (!photo) return
    const newValue = !photo.is_favorite
    setPhotos((prev) => prev.map((p) => p.id === photoId ? { ...p, is_favorite: newValue } : p))

    const currentFavCount = photosRef.current.filter((p) => p.is_favorite).length
    if (newValue && currentFavCount === 0 && !hasAskedForNameRef.current) {
      setShowFavoriteNameModal(true)
    }

    const { error } = await supabase.from('photos').update({ is_favorite: newValue }).eq('id', photoId)
    if (error) {
      setPhotos((prev) => prev.map((p) => p.id === photoId ? { ...p, is_favorite: !newValue } : p))
      toast.error('Error saving')
    } else if (newValue && !isPublic) {
      notifyPhotographer(galleryId, 'favorite_marked', clientName)
    }
  }, [galleryId, isPublic, clientName, supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Toggle private ───────────────────────────────────────────────
  const togglePrivate = useCallback(async (photoId: string) => {
    const photo = photosRef.current.find((p) => p.id === photoId)
    if (!photo) return
    const newVal = !photo.is_private
    setPhotos((prev) => prev.map((p) => p.id === photoId ? { ...p, is_private: newVal } : p))
    const { error } = await supabase.from('photos').update({ is_private: newVal }).eq('id', photoId)
    if (error) {
      setPhotos((prev) => prev.map((p) => p.id === photoId ? { ...p, is_private: !newVal } : p))
      toast.error('Fehler beim Speichern')
    } else {
      toast.success(newVal ? 'Foto privat — nur mit Kunden-PW sichtbar' : 'Foto wieder öffentlich')
    }
  }, [supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Set tag ──────────────────────────────────────────────────────
  const setTag = useCallback(async (photoId: string, tag: PhotoTag) => {
    const photo = photosRef.current.find((p) => p.id === photoId)
    if (!photo) return
    const newTag = photo.tag === tag ? null : tag
    setPhotos((prev) => prev.map((p) => p.id === photoId ? { ...p, tag: newTag } : p))
    setShowTagMenu(null)
    const { error } = await supabase.from('photos').update({ tag: newTag }).eq('id', photoId)
    if (error) {
      setPhotos((prev) => prev.map((p) => p.id === photoId ? { ...p, tag: photo.tag } : p))
      toast.error('Error saving')
    }
  }, [supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Download ─────────────────────────────────────────────────────
  // The last email typed is remembered only to prefill the field; the email is
  // asked once per visit (sessionStorage) so each visitor says who they are.
  const LS_PHOTO_EMAIL = 'ff_client_email'
  const SS_PHOTO_EMAIL = 'ff_photo_dl_email'

  const executePhotoDownload = useCallback(async (photo: Photo, email: string) => {
    try {
      localStorage.setItem(LS_PHOTO_EMAIL, email)
      sessionStorage.setItem(SS_PHOTO_EMAIL, email)
      const a = document.createElement('a')
      a.href = `/api/photos/${photo.id}/download`
      a.download = photo.filename
      a.click()
      fetch(`/api/galleries/${galleryId}/log-photo-download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, photo_id: photo.id, filename: photo.filename }),
      }).catch(() => {})
      notifyPhotographer(galleryId, 'photo_downloaded', clientName || 'Visitante', photo.filename)
    } catch { toast.error('Download fehlgeschlagen') }
  }, [galleryId, clientName, supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  const downloadPhoto = useCallback((photo: Photo) => {
    const visitEmail = sessionStorage.getItem(SS_PHOTO_EMAIL) || ''
    if (visitEmail) {
      executePhotoDownload(photo, visitEmail)
    } else {
      setPhotoEmailInput(localStorage.getItem(LS_PHOTO_EMAIL) || clientEmail || '')
      setPhotoEmailModal(photo)
    }
  }, [clientEmail, executePhotoDownload])

  const submitPhotoEmail = useCallback(async () => {
    if (!photoEmailModal || !photoEmailInput.includes('@')) return
    setPhotoEmailSubmitting(true)
    await executePhotoDownload(photoEmailModal, photoEmailInput)
    setPhotoEmailSubmitting(false)
    setPhotoEmailModal(null)
  }, [photoEmailModal, photoEmailInput, executePhotoDownload])

  const startDlPolling = useCallback((jobId: string) => {
    if (dlPollRef.current) clearInterval(dlPollRef.current)
    dlPollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/galleries/${galleryId}/download/status/${jobId}`)
        const json = await res.json()
        if (json.status === 'ready') {
          clearInterval(dlPollRef.current!); dlPollRef.current = null
          setDlState('sent')
        } else if (json.status === 'failed' || json.status === 'expired') {
          clearInterval(dlPollRef.current!); dlPollRef.current = null
          console.error('[download] job failed:', json.error)
          setDlError(json.error || 'Die Vorbereitung ist fehlgeschlagen. Bitte versuche es erneut.')
          setDlState('error')
        }
      } catch { /* ignore network hiccups */ }
    }, 4000)
  }, [galleryId])

  useEffect(() => () => { if (dlPollRef.current) clearInterval(dlPollRef.current) }, [])

  // Any view without Kunden-level full access — the Gäste-password view on
  // the dedicated gallery link, or the client portal (which has no
  // Kunden-/Gäste-password split of its own) — must only ever download the
  // same non-private photos already shown on screen.
  const isGuestDownload = !canMarkPrivate

  const submitDownloadRequest = async (email: string) => {
    setDlState('submitting')
    setDlError(null)
    try {
      const res = await fetch(`/api/galleries/${galleryId}/download/prepare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, isGuest: isGuestDownload }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Fehler')
      setDlJobId(json.jobId)
      setDlToken(json.downloadToken ?? null)
      notifyPhotographer(galleryId, 'gallery_downloaded', clientName || 'Visitante')
      setDlState('sent')
      startDlPolling(json.jobId)
    } catch (err) {
      setDlError(err instanceof Error ? err.message : 'Fehler')
      setDlState('error')
    }
  }

  const downloadAll = () => {
    if (photos.length === 0) return
    if (dlState === 'sent') return
    setDlState('asking-email')
  }

  // ── Lightbox ─────────────────────────────────────────────────────
  const openLightbox = (index: number) => { setLightboxLoaded(false); setLightboxIndex(index) }
  const closeLightbox = () => setLightboxIndex(null)
  const prevPhoto = useCallback(() => {
    setLightboxLoaded(false)
    setLightboxIndex((i) => (i !== null ? (i - 1 + filteredPhotos.length) % filteredPhotos.length : null))
  }, [filteredPhotos.length])
  const nextPhoto = useCallback(() => {
    setLightboxLoaded(false)
    setLightboxIndex((i) => (i !== null ? (i + 1) % filteredPhotos.length : null))
  }, [filteredPhotos.length])

  // ── Stable callbacks for PhotoCard / MasonryCard ────────────────────────────
  // toggleFavorite / setTag / togglePrivate are already stable useCallbacks —
  // assign directly rather than wrapping again.
  const handleLightbox   = useCallback((index: number) => { setLightboxLoaded(false); setLightboxIndex(index) }, [])
  const handleToggleFav  = toggleFavorite
  const handleSetTag     = setTag
  const handleDownload   = downloadPhoto
  const handleTogglePriv = togglePrivate
  const handleTagMenu    = useCallback((id: string | null) => { setShowTagMenu(id) }, [])

  // Theme-aware colors for toolbar
  const tbBg = theme ? `${theme.surface}E0` : 'rgba(248,247,244,0.9)'
  const tbText = theme ? theme.textMuted : '#7A7670'
  const tbTextHover = theme ? theme.text : '#111110'
  const tbBorder = theme ? theme.border : '#E8E4DC'

  // Wire up hero buttons (rendered server-side) to client actions
  useEffect(() => {
    const dlBtn = document.getElementById('hero-download-btn')
    const favBtn = document.getElementById('hero-favorites-btn')
    if (dlBtn) {
      const handler = () => downloadAll()
      dlBtn.addEventListener('click', handler)
      return () => dlBtn.removeEventListener('click', handler)
    }
    if (favBtn) {
      const handler = () => setFilterTag(f => f === 'favorite' ? null : 'favorite')
      favBtn.addEventListener('click', handler)
      return () => favBtn.removeEventListener('click', handler)
    }
  }, [photos.length, downloadEnabled])

  const totalCount = photoCount ?? photos.length
  const photoCountLabel = filterTag
    ? `${filteredPhotos.length} von ${totalCount.toLocaleString('de-DE')} Bildern`
    : `${totalCount.toLocaleString('de-DE')} Fotos`

  return (
    <>
      {/* ── Favorite List Name Modal ── */}
      {showFavoriteNameModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-6 pt-6 pb-2">
              <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center mb-4">
                <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
              </div>
              <h3 className="text-[17px] font-bold text-[#111110] mb-1" style={{ letterSpacing: '-0.02em' }}>
                Deine Favoritenliste
              </h3>
              <p className="text-[13px] text-[#7A7670] mb-5">
                Gib deiner Favoritenliste einen Namen, damit dein Fotograf sie leicht erkennen kann.
              </p>
              <input
                autoFocus
                value={favoriteNameInput}
                onChange={e => setFavoriteNameInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveFavoriteListName(favoriteNameInput) }}
                placeholder="z.B. Meine Auswahl, Hochzeitsfotos…"
                className="w-full px-4 py-3 text-[14px] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-[#C4A47C] focus:ring-2 focus:ring-[#C4A47C]/15 transition-all"
                maxLength={80}
              />
            </div>
            <div className="flex gap-2 px-6 py-4">
              <button
                onClick={() => saveFavoriteListName(favoriteNameInput || 'Meine Favoriten')}
                disabled={savingFavoriteName}
                className="flex-1 py-2.5 rounded-xl text-[13.5px] font-bold text-white disabled:opacity-50 transition-all"
                style={{ background: '#111110' }}
              >
                {savingFavoriteName ? 'Speichern…' : 'Speichern'}
              </button>
              <button
                onClick={() => { hasAskedForNameRef.current = true; setShowFavoriteNameModal(false) }}
                className="px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all"
                style={{ background: '#F5F4F1', color: '#7A7670' }}
              >
                Überspringen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Single photo email gate modal ── */}
      {photoEmailModal && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-6 pt-6 pb-2">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ background: '#F5F4F1' }}>
                <Download className="w-6 h-6 text-[#111110]" />
              </div>
              <h3 className="text-[17px] font-bold text-[#111110] mb-1" style={{ letterSpacing: '-0.02em' }}>
                Foto herunterladen
              </h3>
              <p className="text-[13px] text-[#7A7670] mb-4">
                Gib deine E-Mail-Adresse ein — sie wird nur für deinen Fotografen gespeichert.
              </p>
              <p className="text-[11px] text-[#7A7670] mb-3 truncate font-medium">{photoEmailModal.filename}</p>
              <input
                autoFocus
                type="email"
                value={photoEmailInput}
                onChange={e => setPhotoEmailInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && photoEmailInput.includes('@')) submitPhotoEmail() }}
                placeholder="deine@email.de"
                className="w-full px-4 py-3 text-[14px] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-[#C4A47C] focus:ring-2 focus:ring-[#C4A47C]/15 transition-all"
              />
            </div>
            <div className="flex gap-2 px-6 py-4">
              <button
                onClick={submitPhotoEmail}
                disabled={photoEmailSubmitting || !photoEmailInput.includes('@')}
                className="flex-1 py-2.5 rounded-xl text-[13.5px] font-bold text-white disabled:opacity-50 transition-all"
                style={{ background: '#111110' }}
              >
                {photoEmailSubmitting ? 'Lädt…' : 'Herunterladen'}
              </button>
              <button
                onClick={() => setPhotoEmailModal(null)}
                className="px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all"
                style={{ background: '#F5F4F1', color: '#7A7670' }}
              >
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Download email modal ── */}
      {(dlState === 'asking-email' || dlState === 'submitting' || dlState === 'preparing' || dlState === 'sent' || dlState === 'error') && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">

            {/* — Email input form — */}
            {(dlState === 'asking-email' || dlState === 'submitting' || dlState === 'error') && (<>
              <div className="px-6 pt-6 pb-2">
                <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ background: '#F5F4F1' }}>
                  <Download className="w-6 h-6 text-[#111110]" />
                </div>
                <h3 className="text-[17px] font-bold text-[#111110] mb-1" style={{ letterSpacing: '-0.02em' }}>
                  Fotos herunterladen
                </h3>
                <p className="text-[13px] text-[#7A7670] mb-5">
                  Wir schicken dir einen Download-Link per E-Mail, sobald deine Fotos fertig verpackt sind.
                </p>
                <input
                  autoFocus
                  type="email"
                  value={dlEmail}
                  onChange={e => setDlEmail(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && dlEmail.includes('@')) submitDownloadRequest(dlEmail) }}
                  placeholder="deine@email.de"
                  className="w-full px-4 py-3 text-[14px] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-[#C4A47C] focus:ring-2 focus:ring-[#C4A47C]/15 transition-all"
                />
                {dlError && <p className="text-[12px] text-red-500 mt-2">{dlError}</p>}
              </div>
              <div className="flex gap-2 px-6 py-4">
                <button
                  onClick={() => submitDownloadRequest(dlEmail)}
                  disabled={dlState === 'submitting' || !dlEmail.includes('@')}
                  className="flex-1 py-2.5 rounded-xl text-[13.5px] font-bold text-white disabled:opacity-50 transition-all"
                  style={{ background: '#111110' }}
                >
                  {dlState === 'submitting' ? 'Wird gesendet…' : 'Link anfordern'}
                </button>
                <button
                  onClick={() => { setDlState('idle'); setDlError(null) }}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all"
                  style={{ background: '#F5F4F1', color: '#7A7670' }}
                >
                  Abbrechen
                </button>
              </div>
            </>)}

            {/* — Confirmation: email on the way — */}
            {dlState === 'sent' && (
              <div className="px-6 py-8 flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'rgba(42,155,104,0.1)' }}>
                  <Check className="w-7 h-7" style={{ color: '#2A9B68' }} />
                </div>
                <div>
                  <p className="text-[16px] font-bold text-[#111110] mb-1" style={{ letterSpacing: '-0.02em' }}>Anfrage erhalten!</p>
                  <p className="text-[13px] text-[#7A7670] leading-relaxed">
                    Deine Fotos werden verpackt.<br/>
                    Du erhältst einen Download-Link an <strong>{dlEmail}</strong> sobald alles fertig ist.
                  </p>
                </div>
                <button
                  onClick={() => setDlState('idle')}
                  className="w-full py-2.5 rounded-xl text-[13.5px] font-bold text-white transition-all hover:opacity-90"
                  style={{ background: '#111110' }}
                >
                  Alles klar!
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ── Sets navigation bar ── */}
      {sections.length > 0 && (
        <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1 no-scrollbar px-4 sm:px-5">
          {/* "Alle Fotos" pill */}
          <button
            onClick={() => setActiveSection(null)}
            className={cn(
              'flex-shrink-0 px-4 py-2 sm:py-1.5 rounded-full text-[19px] sm:text-[17px] font-semibold transition-all',
              activeSection === null
                ? 'text-white'
                : 'hover:opacity-80'
            )}
            style={activeSection === null
              ? { background: theme?.text ?? '#111110', color: theme?.bg ?? '#fff' }
              : { background: theme ? `${theme.surface}CC` : 'rgba(0,0,0,0.06)', color: theme?.textMuted ?? '#7A7670', border: `1px solid ${theme?.border ?? '#E8E4DC'}` }
            }
          >
            Alle Fotos
          </button>

          {/* One pill per section */}
          {sections.map(sec => {
            const isActive = activeSection === sec.id
            const isRenaming = renamingId === sec.id
            return (
              <div key={sec.id} className="group flex-shrink-0 relative flex items-center">
                {isRenaming ? (
                  <input
                    ref={renameInputRef}
                    value={renameTitle}
                    onChange={e => setRenameTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitRename(sec.id)
                      if (e.key === 'Escape') setRenamingId(null)
                    }}
                    onBlur={() => commitRename(sec.id)}
                    className="px-3 py-1.5 rounded-full text-[12.5px] font-semibold outline-none min-w-0 w-28"
                    style={{ background: theme?.surface ?? '#F5F4F1', color: theme?.text ?? '#111110', border: `1.5px solid ${theme?.text ?? '#111110'}` }}
                  />
                ) : (
                  <button
                    onClick={() => setActiveSection(isActive ? null : sec.id)}
                    className={cn(
                      'px-4 py-2 sm:py-1.5 rounded-full text-[17px] sm:text-[15px] font-semibold transition-all',
                      isActive ? 'text-white' : 'hover:opacity-80'
                    )}
                    style={isActive
                      ? { background: theme?.text ?? '#111110', color: theme?.bg ?? '#fff' }
                      : { background: theme ? `${theme.surface}CC` : 'rgba(0,0,0,0.06)', color: theme?.textMuted ?? '#7A7670', border: `1px solid ${theme?.border ?? '#E8E4DC'}` }
                    }
                  >
                    {sec.title}
                    <span className="ml-1.5 text-[16px] sm:text-[14px] opacity-60" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {sectionCounts[sec.id] ?? 0}
                    </span>
                  </button>
                )}

                {/* Edit / delete — only for non-public viewers, shown on hover */}
                {!isPublic && !isRenaming && (
                  <div className="absolute -top-1 -right-1 hidden group-hover:flex items-center gap-0.5 z-10">
                    <button
                      onClick={e => { e.stopPropagation(); setRenamingId(sec.id); setRenameTitle(sec.title) }}
                      className="w-5 h-5 rounded-full flex items-center justify-center transition-all"
                      style={{ background: theme?.surface ?? '#F5F4F1', border: `1px solid ${theme?.border ?? '#E8E4DC'}`, color: theme?.textMuted ?? '#7A7670' }}
                      title="Umbenennen"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); deleteSection(sec.id) }}
                      className="w-5 h-5 rounded-full flex items-center justify-center transition-all"
                      style={{ background: theme?.surface ?? '#F5F4F1', border: `1px solid ${theme?.border ?? '#E8E4DC'}`, color: '#EF4444' }}
                      title="Löschen"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          {/* "+" inline create — only for non-public viewers */}
          {!isPublic && (
            addingSet ? (
              <div className="flex items-center gap-1 flex-shrink-0">
                <input
                  ref={newSetInputRef}
                  value={newSetTitle}
                  onChange={e => setNewSetTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') createSection()
                    if (e.key === 'Escape') { setAddingSet(false); setNewSetTitle('') }
                  }}
                  onBlur={() => { if (!newSetTitle.trim()) { setAddingSet(false); setNewSetTitle('') } }}
                  placeholder="Neues Set…"
                  className="px-3 py-1.5 rounded-full text-[12.5px] outline-none w-32"
                  style={{ background: theme?.surface ?? '#F5F4F1', color: theme?.text ?? '#111110', border: `1.5px solid ${theme?.text ?? '#111110'}` }}
                />
                <button
                  onClick={createSection}
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: theme?.text ?? '#111110', color: theme?.bg ?? '#fff' }}
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAddingSet(true)}
                className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all hover:opacity-80"
                style={{ background: theme ? `${theme.surface}CC` : 'rgba(0,0,0,0.06)', color: theme?.textMuted ?? '#7A7670', border: `1px solid ${theme?.border ?? '#E8E4DC'}` }}
                title="Neues Set"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>
      )}

      {/* ── Toolbar ── */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 mb-6 mx-3 sm:mx-4 px-4 py-3 rounded-2xl sticky top-4 z-20"
        style={{
          background: tbBg,
          border: `1px solid ${tbBorder}`,
          backdropFilter: 'blur(12px)',
          boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
        }}
      >
        {/* Left: photo count + filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <span
            className="text-[18px] font-semibold hidden sm:block"
            style={{ color: tbTextHover, letterSpacing: '-0.01em' }}
          >
            {photoCountLabel}
          </span>

          <div className="hidden sm:block w-px h-4" style={{ background: tbBorder }} />

          {/* Favorites filter — hidden in public mode */}
          {!isPublic && (
            <button
              onClick={() => setFilterTag(filterTag === 'favorite' ? null : 'favorite')}
              className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-[18px] sm:text-[16px] font-semibold transition-all"
              style={{
                background: filterTag === 'favorite' ? '#EF444415' : 'transparent',
                color: filterTag === 'favorite' ? '#EF4444' : tbText,
                border: `1px solid ${filterTag === 'favorite' ? '#EF444430' : tbBorder}`,
              }}
            >
              <Heart className={cn('w-3.5 h-3.5', filterTag === 'favorite' && 'fill-current')} />
              {favoriteCount > 0 ? `${favoriteCount} Favoriten` : 'Favoriten'}
            </button>
          )}

          {/* Tags toggle button — hidden in public mode or when tags disabled */}
          {!isPublic && tagsEnabled && (
            <div className="relative">
              <button
                onClick={() => setShowTagFilters(!showTagFilters)}
                className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-[18px] sm:text-[16px] font-semibold transition-all"
                style={{
                  background: showTagFilters || (filterTag && filterTag !== 'favorite') ? '#C4A47C15' : 'transparent',
                  color: showTagFilters || (filterTag && filterTag !== 'favorite') ? '#C4A47C' : tbText,
                  border: `1px solid ${showTagFilters || (filterTag && filterTag !== 'favorite') ? '#C4A47C30' : tbBorder}`,
                }}
              >
                {filterTag && filterTag !== 'favorite' ? (
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: TAG_CONFIG[filterTag as keyof typeof TAG_CONFIG].bg }} />
                ) : (
                  <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M1 3h10M3 6h6M5 9h2" strokeLinecap="round" />
                  </svg>
                )}
                Tags
              </button>
              {showTagFilters && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowTagFilters(false)} />
                  <div className="absolute left-0 top-full mt-1.5 z-20 rounded-xl overflow-hidden min-w-[150px]"
                    style={{ background: '#FFFFFF', border: '1px solid #E8E4DC', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
                    {(Object.entries(TAG_CONFIG) as Array<[keyof typeof TAG_CONFIG, typeof TAG_CONFIG[keyof typeof TAG_CONFIG]]>).map(([tag, cfg]) => {
                      const count = tagCounts[tag]
                      return (
                        <button
                          key={tag}
                          onClick={() => { setFilterTag(filterTag === tag ? null : tag); setShowTagFilters(false) }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-[12px] font-medium transition-colors"
                          style={{
                            color: filterTag === tag ? '#111110' : '#7A7670',
                            background: filterTag === tag ? `${cfg.bg}15` : 'transparent',
                          }}
                        >
                          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cfg.bg }} />
                          <span className="flex-1 text-left">{cfg.label}</span>
                          <span className="text-[11px]" style={{ color: '#B0ACA6' }}>{count}</span>
                          {filterTag === tag && <span style={{ color: cfg.bg }} className="text-[10px]">✓</span>}
                        </button>
                      )
                    })}
                    {filterTag && filterTag !== 'favorite' && (
                      <button
                        onClick={() => { setFilterTag(null); setShowTagFilters(false) }}
                        className="w-full px-3 py-2 text-[11px] transition-colors border-t text-left"
                        style={{ color: '#B0ACA6', borderColor: '#E8E4DC' }}
                      >
                        Filter entfernen
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {filterTag && filterTag !== 'favorite' && (
            <button onClick={() => setFilterTag(null)} className="text-[11px] transition-colors px-2" style={{ color: tbText }}>
              × Alle
            </button>
          )}
        </div>

        {/* Right: layout + controls + actions */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {/* Layout toggle */}
          <div className="flex items-center gap-0.5 rounded-xl p-1" style={{ background: 'rgba(0,0,0,0.04)', border: `1px solid ${tbBorder}` }}>
            {LAYOUT_OPTIONS.map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                onClick={() => setLayoutPersist(key)}
                title={label}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-all"
                style={{
                  background: layout === key ? '#FFFFFF' : 'transparent',
                  color: layout === key ? '#111110' : tbText,
                  boxShadow: layout === key ? '0 1px 4px rgba(0,0,0,0.10)' : 'none',
                }}
              >
                <Icon className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            ))}
          </div>

          {/* Sort order */}
          <div className="flex items-center gap-0.5 rounded-xl p-1" style={{ background: 'rgba(0,0,0,0.04)', border: `1px solid ${tbBorder}` }}>
            {([
              { key: 'manual', label: 'Manual' },
              { key: 'name-asc', label: 'A→Z' },
              { key: 'name-desc', label: 'Z→A' },
            ] as { key: SortOrder; label: string }[]).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setSortOrder(key)}
                title={key === 'manual' ? 'Manuelle Reihenfolge' : key === 'name-asc' ? 'Name A→Z' : 'Name Z→A'}
                className="px-3 sm:px-2 h-10 sm:h-8 rounded-lg flex items-center justify-center text-[17px] sm:text-[15px] font-semibold transition-all"
                style={{
                  background: sortOrder === key ? '#FFFFFF' : 'transparent',
                  color: sortOrder === key ? '#111110' : tbText,
                  boxShadow: sortOrder === key ? '0 1px 4px rgba(0,0,0,0.10)' : 'none',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Image size controls */}
          <div className="relative">
            <button
              onClick={() => setShowControls(!showControls)}
              className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-[13.5px] sm:text-[12px] font-semibold transition-all"
              style={{
                background: showControls ? '#C4A47C15' : 'transparent',
                color: showControls ? '#C4A47C' : tbText,
                border: `1px solid ${showControls ? '#C4A47C30' : tbBorder}`,
              }}
            >
              <SlidersHorizontal className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
            {showControls && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowControls(false)} />
                <div className="absolute right-0 top-full mt-2 z-20 rounded-2xl p-4 min-w-[200px]"
                  style={{ background: '#FFFFFF', border: '1px solid #E8E4DC', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
                  <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: '#B0ACA6' }}>Image size</p>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px]" style={{ color: '#B0ACA6' }}>S</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={imageSize}
                      onChange={(e) => setSizePersist(Number(e.target.value))}
                      className="flex-1 accent-[#C4A47C]"
                    />
                    <span className="text-[10px]" style={{ color: '#B0ACA6' }}>XL</span>
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-wider mt-4 mb-3" style={{ color: '#B0ACA6' }}>Layout</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {LAYOUT_OPTIONS.map(({ key, icon: Icon, label }) => (
                      <button
                        key={key}
                        onClick={() => setLayoutPersist(key)}
                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all text-[11px] font-medium"
                        style={{
                          background: layout === key ? '#F8F7F4' : 'transparent',
                          color: layout === key ? '#111110' : '#B0ACA6',
                          border: `1px solid ${layout === key ? '#E8E4DC' : 'transparent'}`,
                        }}
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Presentation */}
          <button
            onClick={startPresent}
            className="flex items-center gap-2 px-3 py-2 sm:py-1.5 rounded-xl text-[13.5px] sm:text-[12px] font-semibold transition-all"
            style={{ background: 'transparent', color: tbText, border: `1px solid ${tbBorder}` }}
            onMouseEnter={e => { e.currentTarget.style.color = tbTextHover; e.currentTarget.style.borderColor = '#C4A47C50' }}
            onMouseLeave={e => { e.currentTarget.style.color = tbText; e.currentTarget.style.borderColor = tbBorder }}
          >
            <Maximize2 className="w-5 h-5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Slideshow</span>
          </button>

          {/* Cart: how many photos are picked, and how many included are left */}
          {saleActive && (
            <button
              onClick={() => setCartOpen(true)}
              title={saleFreeMode ? `${cartFreeUsed} von ${freeRemaining} inklusiven Fotos ausgewählt` : 'Warenkorb'}
              className="flex items-center gap-2 px-3 py-2 sm:py-1.5 rounded-xl text-[13.5px] sm:text-[12px] font-semibold transition-all"
              style={cart.length > 0
                ? { background: '#C4A47C', color: '#FFFFFF', border: '1px solid #C4A47C' }
                : { background: 'transparent', color: tbText, border: `1px solid ${tbBorder}` }}
            >
              <ShoppingBag className="w-5 h-5 sm:w-4 sm:h-4" />
              {saleFreeMode ? (
                <span>
                  {cartFreeUsed}/{freeRemaining}<span className="hidden sm:inline"> inklusive</span>
                  {cartExtra > 0 && <span className="ml-1 opacity-70">+{cartExtra}</span>}
                </span>
              ) : (
                <span>{cart.length > 0 ? cart.length : <span className="hidden sm:inline">Warenkorb</span>}</span>
              )}
            </button>
          )}

        </div>
      </div>

      {/* ── Download banner — below navigation so controls come first ── */}
      {downloadEnabled && zipDownloadEnabled && photos.length > 0 && (dlState === 'idle' || dlState === 'asking-email' || dlState === 'submitting' || dlState === 'error' || dlState === 'sent') && (
        <div
          className="mb-5 mx-4 sm:mx-5 rounded-2xl flex items-center justify-between gap-4 px-5 py-4"
          style={{
            background: theme ? `${theme.surface}` : '#F5F4F1',
            border: `1px solid ${theme?.border ?? '#E8E4DC'}`,
          }}
        >
          {dlState === 'sent' ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(42,122,90,0.12)' }}>
                  <Check className="w-4 h-4" style={{ color: '#2A7A5A' }} />
                </div>
                <div className="min-w-0">
                  <p className="text-[18px] font-bold leading-snug" style={{ color: theme?.text ?? '#111110' }}>
                    Anfrage erhalten!
                  </p>
                  <p className="text-[16px] leading-snug mt-0.5" style={{ color: theme?.textMuted ?? '#7A7670' }}>
                    Download-Link wird an <strong>{dlEmail}</strong> geschickt
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: '#C4A47C20' }}
                >
                  <Download className="w-4 h-4" style={{ color: '#C4A47C' }} />
                </div>
                <div className="min-w-0">
                  <p className="text-[18px] font-bold leading-snug" style={{ color: theme?.text ?? '#111110' }}>
                    Alle {photos.length - lockedIds.length} Fotos herunterladen
                  </p>
                  <p className="text-[16px] leading-snug mt-0.5 hidden sm:block" style={{ color: theme?.textMuted ?? '#7A7670' }}>
                    ZIP per E-Mail
                  </p>
                </div>
              </div>
              <button
                onClick={downloadAll}
                disabled={dlState === 'submitting'}
                className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl text-[18px] font-bold text-white disabled:opacity-60 transition-all active:scale-[0.97]"
                style={{ background: '#C4A47C', boxShadow: '0 2px 12px rgba(196,164,124,0.35)' }}
              >
                {dlState === 'submitting'
                  ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Moment…</span></>
                  : <><Download className="w-4 h-4" /><span>Herunterladen</span></>
                }
              </button>
            </>
          )}
        </div>
      )}

      {/* ── Gallery Grid ── */}
      {filteredPhotos.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-white/30 text-sm">Keine Fotos in dieser Auswahl.</p>
          <button onClick={() => setFilterTag(null)} className="mt-2 text-[12px] text-white/40 hover:text-white/70 transition-colors">Reset filter</button>
        </div>
      ) : layout === 'grid' ? (
        /* RASTER — equal square cells, each photo whole inside its cell */
        <div ref={gridRef} className={cn('grid', gridCols)} style={{ gap: `${gap}px` }}>
          {visiblePhotos.map((photo, index) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              index={index}
              className="aspect-square"
              fit="contain"
              thumbWidth={thumbWidth}
              thumbQuality={thumbQuality}
              showTagMenu={showTagMenu}
              tagsEnabled={tagsEnabled}
              downloadEnabled={downloadEnabled}
              canMarkPrivate={canMarkPrivate}
              onLightbox={handleLightbox}
              onToggleFavorite={handleToggleFav}
              onSetTag={handleSetTag}
              onDownload={handleDownload}
              inCart={cartSet.has(photo.id)}
              salePriceCents={salePriceCents}
              saleFreeMode={saleFreeMode}
              onToggleCart={handleToggleCart}
              onTogglePrivate={handleTogglePriv}
              onToggleTagMenu={handleTagMenu}
            />
          ))}
        </div>
      ) : (() => {
        /* MASONRY / SPALTEN — photos uncropped in their own proportions, laid out
           in columns. Photo 1, 2, 3 sit side by side, then 4, 5, 6, so the
           order still reads left to right. */
        const cols = layout === 'columns'
          ? columnCount(imageSize, gridWidth, [1, 2, 2])
          : columnCount(imageSize, gridWidth)
        return (
          <div ref={gridRef} className="flex items-start" style={{ gap: `${gap}px` }}>
            {Array.from({ length: cols }, (_, c) => (
              <div key={c} className="flex-1 min-w-0 flex flex-col" style={{ gap: `${gap}px` }}>
                {visiblePhotos.map((photo, index) => index % cols !== c ? null : (
                  <MasonryCard
                    key={photo.id}
                    photo={photo}
                    index={index}
                    thumbWidth={thumbWidth}
                    thumbQuality={thumbQuality}
                    showTagMenu={showTagMenu}
                    tagsEnabled={tagsEnabled}
                    downloadEnabled={downloadEnabled}
                    canMarkPrivate={canMarkPrivate}
                    onLightbox={handleLightbox}
                    onToggleFavorite={handleToggleFav}
                    onSetTag={handleSetTag}
                    onDownload={handleDownload}
                    inCart={cartSet.has(photo.id)}
                    salePriceCents={salePriceCents}
                    saleFreeMode={saleFreeMode}
                    onToggleCart={handleToggleCart}
                    onTogglePrivate={handleTogglePriv}
                    onToggleTagMenu={handleTagMenu}
                  />
                ))}
              </div>
            ))}
          </div>
        )
      })()}

      {/* ── Load More ── */}
      {visibleCount < filteredPhotos.length && (
        <div className="flex flex-col items-center gap-2 mt-8 mb-4">
          <button
            onClick={() => {
              setVisibleCount(prev => Math.min(prev + 50, filteredPhotos.length))
              window.scrollBy({ top: 300, behavior: 'smooth' })
            }}
            className="px-8 py-3 rounded-xl text-[13px] font-bold text-white transition-all hover:opacity-90 active:scale-95"
            style={{ background: '#111110', boxShadow: '0 2px 12px rgba(0,0,0,0.18)' }}
          >
            Mehr laden ({filteredPhotos.length - visibleCount} weitere)
          </button>
          <span className="text-[11px]" style={{ color: '#B0ACA6' }}>
            {visibleCount} von {filteredPhotos.length} Fotos
          </span>
        </div>
      )}

      {/* ── LIGHTBOX ── */}
      {lightboxIndex !== null && currentPhoto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center lb-in"
          style={{ background: '#0B0B0A' }}
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ${lightboxIndex + 1} von ${filteredPhotos.length}`}
          onClick={() => { if (justSwiped.current) { justSwiped.current = false; return } closeLightbox() }}
          onMouseMove={resetHideTimer}
          onTouchStart={e => { touchStartX.current = e.touches[0].clientX; resetHideTimer() }}
          onTouchEnd={e => {
            const delta = e.changedTouches[0].clientX - touchStartX.current
            if (Math.abs(delta) > 50) {
              justSwiped.current = true
              if (delta > 0) prevPhoto(); else nextPhoto()
            }
          }}
        >
          {/* Top bar — auto-hides */}
          <div
            className={cn('absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/70 to-transparent z-10 transition-opacity duration-300', hideControls ? 'opacity-0 pointer-events-none' : 'opacity-100')}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-white/70 text-[13px] tracking-[0.08em] tabular-nums">{lightboxIndex + 1} <span className="text-white/35">/ {filteredPhotos.length}</span></span>
            <div className="flex items-center gap-2">
              {currentPhoto.locked && saleActive && (
                <SaleBadge large inCart={cartSet.has(currentPhoto.id)} priceCents={salePriceCents} freeMode={saleFreeMode} onToggle={() => handleToggleCart(currentPhoto.id)} />
              )}
              {downloadEnabled && !currentPhoto.locked && (
                <button onClick={() => downloadPhoto(currentPhoto)} className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm transition-all">
                  <Download className="w-4 h-4" /> Download
                </button>
              )}
              <button onClick={closeLightbox} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {/* Left arrow — desktop only, auto-hides */}
          {!isMobile && (
            <button
              onClick={(e) => { e.stopPropagation(); prevPhoto() }}
              className={cn('absolute left-4 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all', hideControls ? 'opacity-0 pointer-events-none' : 'opacity-100')}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {/* Media — fills full viewport */}
          <div className="absolute inset-0 flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {!lightboxLoaded && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-6 h-6 text-white/30 animate-spin" /></div>}
            {/* The grid thumbnail is already cached: show it at once, the sharp version replaces it */}
            {currentPhoto.media_type !== 'video' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`ph-${currentPhoto.id}`}
                src={getThumbnailUrl(currentPhoto, thumbWidth, thumbQuality)}
                alt=""
                aria-hidden
                className="absolute inset-0 w-full h-full object-contain"
              />
            )}
            {currentPhoto.media_type === 'video' ? (
              <video
                key={currentPhoto.id}
                src={currentPhoto.storage_url}
                controls
                autoPlay
                playsInline
                className={cn('object-contain transition-opacity duration-300', lightboxLoaded ? 'opacity-100' : 'opacity-0')}
                style={{ maxWidth: '100vw', maxHeight: '100vh', width: 'auto', height: 'auto' }}
                onLoadedMetadata={() => setLightboxLoaded(true)}
              />
            ) : (
              <img
                key={currentPhoto.id}
                src={getLightboxUrl(currentPhoto)}
                alt={currentPhoto.filename}
                className={cn('relative object-contain', lightboxLoaded ? 'lb-img-in' : 'opacity-0')}
                style={{ maxWidth: '100vw', maxHeight: '100vh', width: 'auto', height: 'auto' }}
                onLoad={() => setLightboxLoaded(true)}
                loading="eager"
              />
            )}
          </div>
          {/* Right arrow — desktop only, auto-hides */}
          {!isMobile && (
            <button
              onClick={(e) => { e.stopPropagation(); nextPhoto() }}
              className={cn('absolute right-4 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all', hideControls ? 'opacity-0 pointer-events-none' : 'opacity-100')}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
          {/* Bottom bar — auto-hides */}
          <div
            className={cn('absolute bottom-0 left-0 right-0 flex items-center justify-center gap-3 pb-6 pt-12 bg-gradient-to-t from-black/70 to-transparent z-10 transition-opacity duration-300', hideControls ? 'opacity-0 pointer-events-none' : 'opacity-100')}
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => toggleFavorite(currentPhoto.id)} className={cn('flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all', currentPhoto.is_favorite ? 'bg-rose-500 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-white')}>
              <Heart className={cn('w-4 h-4', currentPhoto.is_favorite && 'fill-white')} />
              Favorit
            </button>
            {/* Tag buttons — color only, no text */}
            {tagsEnabled && (
              <div className="flex items-center gap-2">
                {(Object.entries(TAG_CONFIG) as Array<[keyof typeof TAG_CONFIG, typeof TAG_CONFIG[keyof typeof TAG_CONFIG]]>).map(([tag, cfg]) => (
                  <button
                    key={tag}
                    onClick={() => setTag(currentPhoto.id, tag)}
                    title={cfg.label}
                    className="transition-all"
                    style={{
                      width: currentPhoto.tag === tag ? '36px' : '28px',
                      height: currentPhoto.tag === tag ? '36px' : '28px',
                      borderRadius: '50%',
                      background: cfg.bg,
                      border: currentPhoto.tag === tag ? '3px solid white' : '2px solid rgba(255,255,255,0.2)',
                      boxShadow: currentPhoto.tag === tag ? `0 0 0 2px ${cfg.bg}` : 'none',
                      opacity: currentPhoto.tag && currentPhoto.tag !== tag ? 0.4 : 1,
                    }}
                  />
                ))}
                {currentPhoto.tag && (
                  <button
                    onClick={() => setTag(currentPhoto.id, currentPhoto.tag ?? null)}
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
                    style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.4)' }}
                    title="Tag entfernen"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
            <PhotoComments
              photoId={currentPhoto.id}
              projectId={projectId}
              token={token}
              clientName={clientName}
              commentsEnabled={commentsEnabled}
            />
          </div>
        </div>
      )}

      {/* ── SLIDESHOW MODE ── */}
      {presentMode && photos.length > 0 && (
        <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center">
            {!presentLoaded && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-8 h-8 text-white/20 animate-spin" /></div>}
            <img
              key={photos[presentIndex].id}
              src={getLightboxUrl(photos[presentIndex])}
              alt={photos[presentIndex].filename}
              className={cn('max-w-full max-h-full object-contain transition-opacity duration-700', presentLoaded ? 'opacity-100' : 'opacity-0')}
              onLoad={() => setPresentLoaded(true)}
            />
          </div>
          {presentPlaying && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10">
              <div key={`${presentIndex}-${presentPlaying}`} className="h-full bg-white/60 rounded-full" style={{ animation: `slideProgress ${SLIDE_DURATION}ms linear forwards` }} />
            </div>
          )}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-5 bg-gradient-to-b from-black/80 to-transparent z-10">
            <div className="flex items-center gap-3">
              <span className="text-white/60 text-sm font-medium">{galleryTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white/30 text-sm font-mono">{presentIndex + 1} / {photos.length}</span>
              <button onClick={exitPresent} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all ml-2"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <button onClick={presentPrev} className="absolute left-4 z-10 w-12 h-12 rounded-full bg-white/8 hover:bg-white/18 flex items-center justify-center text-white transition-all"><ChevronLeft className="w-6 h-6" /></button>
          <button onClick={presentNext} className="absolute right-4 z-10 w-12 h-12 rounded-full bg-white/8 hover:bg-white/18 flex items-center justify-center text-white transition-all"><ChevronRight className="w-6 h-6" /></button>
          <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-3 z-10">
            <button onClick={() => setPresentPlaying((p) => !p)} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-all">
              {presentPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {presentPlaying ? 'Pause' : 'Abspielen'}
            </button>
            <div className="hidden md:flex items-center gap-1 max-w-xs overflow-hidden">
              {photos.slice(Math.max(0, presentIndex - 2), presentIndex + 3).map((p, i) => {
                const realIndex = Math.max(0, presentIndex - 2) + i
                return (
                  <button key={p.id} onClick={() => { setPresentLoaded(false); setPresentIndex(realIndex) }} className={cn('flex-shrink-0 rounded overflow-hidden transition-all', realIndex === presentIndex ? 'ring-2 ring-white opacity-100' : 'opacity-40 hover:opacity-70')} style={{ width: 40, height: 28 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={getThumbnailUrl(p, 120)} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {saleActive && sale && (
        <SaleCart
          galleryId={galleryId}
          sale={sale}
          cartIds={cart}
          lockedCount={lockedIds.length}
          onAddAll={() => updateCart(lockedIds)}
          onSetCart={ids => updateCart(ids)}
          open={cartOpen}
          onOpenChange={setCartOpen}
          onClear={() => updateCart([])}
          defaultName={clientName}
          defaultEmail={clientEmail}
        />
      )}

      <style>{`
        img[src*="/preview/"] { -webkit-touch-callout: none; -webkit-user-drag: none; user-select: none; -webkit-user-select: none; }
        @keyframes slideProgress {
          from { width: 0%; }
          to   { width: 100%; }
        }
      `}</style>
    </>
  )
}
