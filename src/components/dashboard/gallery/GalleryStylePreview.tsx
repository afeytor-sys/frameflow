'use client'

import type { GalleryTheme, TypographyPreset } from '@/lib/galleryThemes'
import { getSpacingGap } from '@/lib/galleryThemes'

interface Props {
  theme: GalleryTheme
  typo: TypographyPreset
  hero: string
  spacing: string
  title: string
  coverSrc: string | null
  focalX?: number
  focalY?: number
  /** Small photo URLs for the grid under the cover. */
  thumbs: string[]
  /** 'desktop' is 16:10, 'mobile' is a phone screen. */
  device?: 'desktop' | 'mobile'
}

const FULL_BLEED = ['cinematic', 'frame', 'luxury']

/**
 * Miniature of the client gallery: cover area in the chosen layout plus the
 * first photos in the chosen colours and spacing. Sizes use container query
 * units, so the same component works as a small card and as a large preview.
 */
export default function GalleryStylePreview({
  theme, typo, hero, spacing, title, coverSrc, focalX = 50, focalY = 50, thumbs, device = 'desktop',
}: Props) {
  const mobile = device === 'mobile'
  const pos = `${focalX}% ${focalY}%`
  const showImg = !!coverSrc && hero !== 'minimal'
  const fullBleed = FULL_BLEED.includes(hero)
  const cols = mobile ? 3 : theme.grid === '2col' ? 3 : theme.grid === '4col' ? 5 : 4
  const gapPx = Math.max(1, Math.round(getSpacingGap(spacing) / (mobile ? 5 : 4)))
  const titleSize = mobile ? '7.5cqw' : hero === 'journal' ? '4.6cqw' : '4cqw'

  const titleStyle = (onImage: boolean): React.CSSProperties => ({
    fontFamily: typo.fontFamily,
    fontWeight: typo.titleWeight,
    letterSpacing: typo.titleTracking,
    lineHeight: typo.titleLineHeight,
    fontSize: titleSize,
    color: onImage ? 'rgba(255,255,255,0.95)' : theme.text,
    textShadow: onImage ? '0 1px 12px rgba(0,0,0,0.35)' : undefined,
    margin: 0,
  })
  const subtitle = (onImage: boolean) => (
    <p style={{
      margin: 0,
      fontFamily: typo.fontFamily,
      fontSize: mobile ? '3cqw' : '1.4cqw',
      letterSpacing: typo.subtitleTracking,
      textTransform: typo.subtitleUppercase ? 'uppercase' : 'none',
      color: onImage ? 'rgba(255,255,255,0.75)' : theme.textMuted,
    }}>Galerie</p>
  )
  const img = (style?: React.CSSProperties) => coverSrc
    ? <img src={coverSrc} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, display: 'block', ...style }} />
    : <div style={{ width: '100%', height: '100%', background: theme.surface, ...style }} />

  const heroArea = () => {
    if (hero === 'editorial' && showImg) return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
        {img()}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '1cqw', padding: '0 7% 9%' }}>
          {subtitle(false)}<p style={titleStyle(false)}>{title}</p>
        </div>
      </div>
    )
    if (hero === 'journal') return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2cqw', padding: '0 8%' }}>
        {showImg && <div style={{ width: mobile ? '62%' : '42%', aspectRatio: '3/2', overflow: 'hidden', boxShadow: '0 4px 18px rgba(0,0,0,0.12)' }}>{img()}</div>}
        <p style={{ ...titleStyle(false), textAlign: 'center' }}>{title}</p>
        <div style={{ width: '6%', height: 1, background: theme.accent, opacity: 0.6 }} />
      </div>
    )
    if (hero === 'classic') return (
      <div style={{ height: '100%', display: 'grid', gridTemplateRows: showImg ? '68% 32%' : '1fr' }}>
        {showImg && img()}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.8cqw', borderBottom: `1px solid ${theme.border}` }}>
          <p style={{ ...titleStyle(false), textAlign: 'center' }}>{title}</p>{subtitle(false)}
        </div>
      </div>
    )
    if (hero === 'minimal' || !showImg) return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.2cqw' }}>
        {subtitle(false)}<p style={{ ...titleStyle(false), textAlign: 'center' }}>{title}</p>
      </div>
    )
    // Full-bleed cover: cinematic / frame / luxury
    const centered = hero !== 'cinematic'
    return (
      <div style={{ position: 'relative', height: '100%' }}>
        {img({ position: 'absolute', inset: 0 })}
        <div style={{
          position: 'absolute', inset: 0,
          background: hero === 'frame'
            ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.45) 100%)'
            : 'linear-gradient(to bottom, rgba(0,0,0,0.05) 0%, transparent 35%, rgba(0,0,0,0.55) 100%)',
        }} />
        {hero === 'frame' && <div style={{ position: 'absolute', inset: '4.5%', border: '1px solid rgba(255,255,255,0.35)' }} />}
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: '1cqw',
          alignItems: centered ? 'center' : 'flex-start',
          justifyContent: hero === 'frame' ? 'center' : 'flex-end',
          textAlign: centered ? 'center' : 'left',
          padding: hero === 'frame' ? '0 12%' : mobile ? '0 7% 9%' : '0 6% 6%',
        }}>
          {subtitle(true)}<p style={titleStyle(true)}>{title}</p>
          {hero === 'luxury' && <div style={{ width: '5%', height: 1, background: 'rgba(255,255,255,0.5)', marginTop: '0.6cqw' }} />}
        </div>
      </div>
    )
  }

  const gridCount = cols * (mobile ? 4 : 2)
  const cells = Array.from({ length: gridCount }, (_, i) => thumbs[i % Math.max(thumbs.length, 1)] ?? null)

  return (
    <div style={{
      containerType: 'inline-size',
      width: '100%',
      aspectRatio: mobile ? '9 / 19' : '16 / 10',
      background: theme.bg,
      overflow: 'hidden',
      display: 'grid',
      gridTemplateRows: mobile ? (fullBleed ? '52% 1fr' : '44% 1fr') : '68% 1fr',
      fontFamily: typo.fontFamily,
    }}>
      {typo.fontImport && <link rel="stylesheet" href={typo.fontImport} precedence="default" />}
      <div style={{ minHeight: 0, overflow: 'hidden' }}>{heroArea()}</div>
      <div style={{
        minHeight: 0, overflow: 'hidden',
        display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, alignContent: 'start',
        gap: gapPx, padding: spacing === 'airy' ? '3% 4%' : spacing === 'compact' ? '1%' : '2% 2.5%',
      }}>
        {cells.map((src, i) => (
          <div key={i} style={{ aspectRatio: '1', overflow: 'hidden', background: theme.surface }}>
            {src && <img src={src} alt="" loading="lazy" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
          </div>
        ))}
      </div>
    </div>
  )
}
