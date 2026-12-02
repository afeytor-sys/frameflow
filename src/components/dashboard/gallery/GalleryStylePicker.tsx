'use client'

import { Check } from 'lucide-react'
import { GALLERY_STYLES, getTheme, getTypographyPreset } from '@/lib/galleryThemes'
import GalleryStylePreview from './GalleryStylePreview'

/** A soft landscape as a stand-in photo, so layouts show their shape before any upload. */
function samplePhoto(top: string, bottom: string, hill: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="300" height="200" fill="url(#s)"/><path d="M0 150 Q80 105 160 140 T300 125 V200 H0Z" fill="${hill}"/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const SAMPLE_COVER = samplePhoto('#d9c7b0', '#efe4d6', '#8f7a63')
const SAMPLE_THUMBS = [
  samplePhoto('#c9d3d6', '#e8ecec', '#7d8a86'),
  samplePhoto('#e3cfc0', '#f3e8df', '#a88672'),
  samplePhoto('#cfd6c4', '#eceee5', '#7f8b6f'),
  samplePhoto('#d8cdd8', '#efe9ef', '#8c7c8c'),
]

interface Props {
  value: string
  onChange: (styleKey: string) => void
  /** Smaller cards for narrow modals. */
  compact?: boolean
}

/** Style choice for a new gallery: six complete looks instead of separate colour, font and layout options. */
export default function GalleryStylePicker({ value, onChange, compact = false }: Props) {
  return (
    <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'}`}>
      {GALLERY_STYLES.map(style => {
        const active = value === style.key
        return (
          <button
            key={style.key}
            type="button"
            onClick={() => onChange(style.key)}
            className="relative rounded-xl overflow-hidden text-left transition-all"
            style={{
              border: active ? '2px solid var(--accent)' : '2px solid var(--border-color)',
              boxShadow: active ? '0 0 0 3px rgba(196,164,124,0.2)' : 'none',
            }}
          >
            <GalleryStylePreview
              theme={getTheme(style.theme)}
              typo={getTypographyPreset(style.typography)}
              hero={style.hero}
              spacing={style.spacing}
              title="Anna & Ben"
              coverSrc={SAMPLE_COVER}
              thumbs={SAMPLE_THUMBS}
            />
            <div className="px-2.5 py-2" style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-color)' }}>
              <p className="text-[12px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>{style.name}</p>
              {!compact && (
                <p className="text-[10.5px] leading-snug mt-0.5 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{style.description}</p>
              )}
            </div>
            {active && (
              <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'var(--accent)' }}>
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}
