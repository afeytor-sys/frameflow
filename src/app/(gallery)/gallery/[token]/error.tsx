'use client'

import { Images } from 'lucide-react'

/**
 * Shown when the gallery could not be loaded (e.g. a brief database outage).
 * Unlike a normal page, this screen is never cached, so the next visit tries
 * again.
 */
export default function GalleryError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ minHeight: '100vh', background: '#F8F7F4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px', textAlign: 'center', fontFamily: 'var(--font-body), system-ui, sans-serif' }}>
      <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#F0EEE9', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
        <Images style={{ width: 28, height: 28, color: '#9A9590' }} />
      </div>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8, color: '#111110', letterSpacing: '-0.02em' }}>Galerie konnte nicht geladen werden</h2>
      <p style={{ color: '#7A7670', fontSize: '0.875rem', maxWidth: 360, marginBottom: 20 }}>
        Bitte versuche es in ein paar Sekunden noch einmal. Falls es weiterhin nicht klappt, kontaktiere deinen Fotografen.
      </p>
      <button
        onClick={() => { reset(); window.location.reload() }}
        style={{ padding: '10px 20px', borderRadius: 999, border: 'none', background: '#111110', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
      >
        Neu laden
      </button>
    </div>
  )
}
