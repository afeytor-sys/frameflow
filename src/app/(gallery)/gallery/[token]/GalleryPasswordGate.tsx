'use client'

import { useState, useEffect } from 'react'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'

/** What the password screen shows: the gallery's cover, title and typography. */
export interface GateCover {
  imageUrl: string | null
  /** Tiny version of the cover, shown blurred while the full one loads. */
  placeholderUrl: string | null
  focalX: number
  focalY: number
  title: string
  date: string | null
  studioName: string | null
  logoUrl: string | null
  fontFamily: string
  fontImport: string | null
  titleWeight: number | string
  titleTracking: string
}

// ── Single-password mode ─────────────────────────────────────────────────────
interface SingleProps {
  password: string
  cover?: GateCover
  children: React.ReactNode
  guestPassword?: never
  publicContent?: never
  allContent?: never
}

// ── Two-password mode (Kunden + Gast) ────────────────────────────────────────
// Both photo sets are pre-rendered server-side as ReactNode and passed as props.
interface DualProps {
  cover?: GateCover
  password: string          // Kunden-Password → full access (all photos)
  guestPassword: string     // Gast-Password   → limited access (no private photos)
  publicContent: React.ReactNode   // pre-rendered JSX for public photos
  allContent: React.ReactNode      // pre-rendered JSX for all photos
  children?: never
}

type Props = SingleProps | DualProps

export default function GalleryPasswordGate(props: Props) {
  const isDual = 'guestPassword' in props && !!props.guestPassword

  const [unlocked, setUnlocked] = useState(false)
  const [unlockedContent, setUnlockedContent] = useState<React.ReactNode>(null)
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [checking, setChecking] = useState(true)
  // Keeps the password screen on top for a moment after unlocking, so it can fade away
  const [leaving, setLeaving] = useState(false)
  const [shake, setShake] = useState(0)
  const [coverLoaded, setCoverLoaded] = useState(false)

  useEffect(() => {
    if (isDual) {
      const dp = props as DualProps
      const kundenKey = `gallery_pw_${btoa(dp.password)}`
      const gastKey   = `gallery_pw_${btoa(dp.guestPassword)}`
      if (sessionStorage.getItem(kundenKey) === '1') {
        setUnlockedContent(dp.allContent)
        setUnlocked(true)
      } else if (sessionStorage.getItem(gastKey) === '1') {
        setUnlockedContent(dp.publicContent)
        setUnlocked(true)
      }
    } else {
      const sp = props as SingleProps
      const key = `gallery_pw_${btoa(sp.password)}`
      if (sessionStorage.getItem(key) === '1') setUnlocked(true)
    }
    setChecking(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()

    if (isDual) {
      const dp = props as DualProps
      if (trimmed === dp.password.trim()) {
        sessionStorage.setItem(`gallery_pw_${btoa(dp.password)}`, '1')
        setUnlockedContent(dp.allContent)
        setUnlocked(true)
        setError(false)
        setLeaving(true)
      } else if (trimmed === dp.guestPassword.trim()) {
        sessionStorage.setItem(`gallery_pw_${btoa(dp.guestPassword)}`, '1')
        setUnlockedContent(dp.publicContent)
        setUnlocked(true)
        setError(false)
        setLeaving(true)
      } else {
        setError(true)
        setInput('')
        setShake(n => n + 1)
      }
    } else {
      const sp = props as SingleProps
      if (trimmed === sp.password.trim()) {
        sessionStorage.setItem(`gallery_pw_${btoa(sp.password)}`, '1')
        setUnlocked(true)
        setError(false)
        setLeaving(true)
      } else {
        setError(true)
        setInput('')
        setShake(n => n + 1)
      }
    }
  }

  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setLeaving(false), 700)
    return () => clearTimeout(t)
  }, [leaving])

  if (checking) return null

  const c = props.cover
  const sans = '"DM Sans", system-ui, sans-serif'
  const font = c?.fontFamily ?? sans
  const rise = (delay: number): React.CSSProperties => ({ animationDelay: `${delay}ms`, textShadow: '0 1px 14px rgba(0,0,0,0.45)' })

  const screen = (
    <div
      className={leaving ? 'gate-out' : undefined}
      style={{
        position: 'fixed', inset: 0, zIndex: 200, overflow: 'hidden',
        background: '#0E0D0C', color: '#FFFFFF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {c?.fontImport && <link rel="stylesheet" href={c.fontImport} />}

      {/* Cover photo: blurred preview first, then the full photo comes into focus */}
      {c?.placeholderUrl && (
        <div aria-hidden className="hero-ph" style={{ backgroundImage: `url(${c.placeholderUrl})`, backgroundPosition: `${c.focalX}% ${c.focalY}%` }} />
      )}
      {c?.imageUrl && (
        <div aria-hidden className="gallery-hero-kb" style={{ position: 'absolute', inset: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={c.imageUrl}
            alt=""
            fetchPriority="high"
            decoding="async"
            onLoad={() => setCoverLoaded(true)}
            className={`img-reveal${coverLoaded ? ' is-loaded' : ''}`}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${c.focalX}% ${c.focalY}%`, display: 'block' }}
          />
        </div>
      )}
      <div aria-hidden style={{
        position: 'absolute', inset: 0,
        background: c?.imageUrl
          ? 'radial-gradient(ellipse 60% 55% at center, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 100%), linear-gradient(rgba(0,0,0,0.38), rgba(0,0,0,0.38))'
          : 'radial-gradient(ellipse at center, #22201D 0%, #0E0D0C 100%)',
      }} />

      <div style={{ position: 'relative', width: '100%', maxWidth: 440, padding: '0 28px', textAlign: 'center' }}>
        {(c?.studioName || c?.logoUrl) && (
          <div className="gate-rise" style={{ ...rise(100), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c?.logoUrl && <img src={c.logoUrl} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', opacity: 0.9 }} />}
            {c?.studioName && (
              <p style={{ margin: 0, fontFamily: sans, fontSize: 11, fontWeight: 500, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.78)' }}>
                {c.studioName}
              </p>
            )}
          </div>
        )}

        <h1 className="gate-rise" style={{
          ...rise(250),
          margin: '22px 0 0', fontFamily: font, fontWeight: c?.titleWeight ?? 400,
          letterSpacing: c?.titleTracking ?? '-0.01em', lineHeight: 1.08,
          fontSize: 'clamp(2.2rem, 6vw, 4.2rem)', color: 'rgba(255,255,255,0.96)',
          textShadow: '0 2px 30px rgba(0,0,0,0.35)', overflowWrap: 'break-word',
        }}>
          {c?.title ?? 'Galerie'}
        </h1>
        {c?.date && (
          <p className="gate-rise" style={{ ...rise(350), margin: '14px 0 0', fontFamily: font, fontSize: 16, color: 'rgba(255,255,255,0.8)', letterSpacing: '0.04em' }}>
            {c.date}
          </p>
        )}

        <div className="gate-rise" style={{ ...rise(450), width: 36, height: 1, background: 'rgba(255,255,255,0.4)', margin: '36px auto 28px' }} />

        <div className="gate-rise" style={rise(550)}>
          <p style={{ margin: '0 0 18px', fontFamily: sans, fontSize: 13, lineHeight: 1.55, color: 'rgba(255,255,255,0.78)' }}>
            Diese Galerie ist privat.<br />Gib dein Passwort ein, um sie zu öffnen.
          </p>

          <form key={shake} onSubmit={handleSubmit} className={shake > 0 ? 'gate-shake' : undefined}>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={input}
                onChange={e => { setInput(e.target.value); setError(false) }}
                placeholder="Passwort"
                aria-label="Passwort"
                aria-invalid={error}
                autoComplete="current-password"
                autoFocus
                className="gate-input"
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '14px 88px 14px 44px',
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
                  border: `1px solid ${error ? 'rgba(255,170,160,0.85)' : 'rgba(255,255,255,0.28)'}`,
                  borderRadius: 999, outline: 'none',
                  fontFamily: sans, fontSize: 16, letterSpacing: showPw ? '0.02em' : '0.18em',
                  color: '#FFFFFF', textAlign: 'center',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPw(p => !p)}
                aria-label={showPw ? 'Passwort verbergen' : 'Passwort anzeigen'}
                style={{ position: 'absolute', right: 52, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.6)', display: 'flex', padding: 6 }}
              >
                {showPw ? <EyeOff style={{ width: 16, height: 16 }} /> : <Eye style={{ width: 16, height: 16 }} />}
              </button>
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Galerie öffnen"
                style={{
                  position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
                  width: 38, height: 38, borderRadius: '50%', border: 'none',
                  background: '#FFFFFF', color: '#111111',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: input.trim() ? 'pointer' : 'default',
                  opacity: input.trim() ? 1 : 0.35,
                }}
              >
                <ArrowRight style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </form>

          <p role="alert" style={{ minHeight: 20, margin: '12px 0 0', fontFamily: sans, fontSize: 12.5, color: '#FFC2B8' }}>
            {error ? 'Das Passwort stimmt leider nicht.' : ''}
          </p>

          {isDual && (
            <p style={{ margin: '6px 0 0', fontFamily: sans, fontSize: 11.5, lineHeight: 1.6, color: 'rgba(255,255,255,0.6)' }}>
              Kunden-Passwort: alle Fotos · Gast-Passwort: freigegebene Fotos
            </p>
          )}
        </div>
      </div>
    </div>
  )

  if (unlocked) {
    const content = isDual ? unlockedContent : (props as SingleProps).children
    return <>{content}{leaving && screen}</>
  }

  return screen
}
