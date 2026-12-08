'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, Eye, EyeOff } from 'lucide-react'

interface Props {
  projectId: string
  studioName: string
  logoUrl?: string | null
}

/**
 * Password screen for a client portal with a portal password. The password is
 * checked by /api/projects/[id]/unlock-portal, never in the browser; on success
 * the server sees the access cookie and sends the portal instead of this screen.
 */
export default function PortalPasswordGate({ projectId, studioName, logoUrl }: Props) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [awaitingPortal, setAwaitingPortal] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || busy || awaitingPortal) return
    setBusy(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/unlock-portal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: input }),
      })
      if (res.ok) {
        setError(null)
        setAwaitingPortal(true)
        startRefresh(() => router.refresh())
      } else {
        setError(res.status === 429
          ? 'Zu viele Versuche. Bitte warte ein paar Minuten.'
          : res.status === 401
            ? 'Falsches Passwort. Bitte versuche es erneut.'
            : 'Das hat nicht geklappt. Bitte versuche es noch einmal.')
        setInput('')
      }
    } catch {
      setError('Das hat nicht geklappt. Bitte versuche es noch einmal.')
    } finally {
      setBusy(false)
    }
  }

  // Refresh finished but this screen is still shown → the cookie didn't stick
  useEffect(() => {
    if (awaitingPortal && !refreshing) {
      setAwaitingPortal(false)
      setError('Das hat nicht geklappt. Bitte versuche es noch einmal.')
    }
  }, [awaitingPortal, refreshing])

  return (
    <div style={{
      minHeight: '100vh',
      background: '#FAFAF8',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: '#FFFFFF',
        borderRadius: '24px',
        border: '1px solid #E5E7EB',
        boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}>
        {/* Top accent */}
        <div style={{ height: '4px', background: 'linear-gradient(90deg, #C4A47C, #D4B48C)' }} />

        <div style={{ padding: '36px 32px' }}>
          {/* Logo / Studio */}
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={studioName}
                style={{ height: '36px', width: 'auto', objectFit: 'contain', margin: '0 auto 12px' }}
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-light.jpg" alt="Fotonizer" style={{ width: '28px', height: '28px', borderRadius: '8px', objectFit: 'cover', display: 'block' }} />
                <span style={{ fontFamily: '"DM Sans", system-ui, sans-serif', fontWeight: 700, fontSize: '16px', color: '#111827', letterSpacing: '-0.01em' }}>
                  {studioName}
                </span>
              </div>
            )}

            {/* Lock icon */}
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '16px',
              background: 'rgba(196,164,124,0.12)',
              border: '1px solid rgba(196,164,124,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <Lock style={{ width: '22px', height: '22px', color: '#C4A47C' }} />
            </div>

            <h1 style={{
              fontFamily: '"DM Sans", system-ui, sans-serif',
              fontSize: '20px',
              fontWeight: 800,
              color: '#111827',
              letterSpacing: '-0.03em',
              margin: '0 0 6px',
            }}>
              Passwort erforderlich
            </h1>
            <p style={{
              fontFamily: '"DM Sans", system-ui, sans-serif',
              fontSize: '13px',
              color: '#6B7280',
              margin: 0,
              lineHeight: 1.5,
            }}>
              This portal is password protected.<br />
              Bitte gib das Passwort ein, um fortzufahren.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div style={{ position: 'relative', marginBottom: '12px' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={input}
                onChange={e => { setInput(e.target.value); setError(null) }}
                placeholder="Passwort eingeben..."
                autoFocus
                style={{
                  width: '100%',
                  padding: '12px 44px 12px 16px',
                  borderRadius: '12px',
                  border: error ? '1.5px solid #EF4444' : '1.5px solid #E5E7EB',
                  background: error ? 'rgba(239,68,68,0.04)' : '#F9FAFB',
                  fontFamily: '"DM Sans", system-ui, sans-serif',
                  fontSize: '14px',
                  color: '#111827',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 150ms',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPw(p => !p)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#9CA3AF',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0,
                }}
              >
                {showPw
                  ? <EyeOff style={{ width: '16px', height: '16px' }} />
                  : <Eye style={{ width: '16px', height: '16px' }} />
                }
              </button>
            </div>

            {error && (
              <p style={{
                fontFamily: '"DM Sans", system-ui, sans-serif',
                fontSize: '12px',
                color: '#EF4444',
                marginBottom: '12px',
                textAlign: 'center',
              }}>
                ❌ {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!input.trim() || busy || awaitingPortal}
              style={{
                width: '100%',
                padding: '13px',
                borderRadius: '12px',
                background: input.trim() ? '#C4A47C' : '#E5E7EB',
                color: input.trim() ? '#FFFFFF' : '#9CA3AF',
                border: 'none',
                fontFamily: '"DM Sans", system-ui, sans-serif',
                fontSize: '14px',
                fontWeight: 700,
                cursor: input.trim() ? 'pointer' : 'not-allowed',
                transition: 'all 150ms',
                letterSpacing: '-0.01em',
              }}
            >
              Open portal →
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
