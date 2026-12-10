// Shared snippets for the German SEO posts (December 2026).

export function cta(title: string, text: string, href = '/signup', button = 'Kostenlos starten →'): string {
  return `
<div style="background:var(--accent-muted);border:1px solid rgba(196,164,124,0.25);border-radius:16px;padding:1.5rem 2rem;margin:3rem 0;text-align:center;">
  <p style="margin:0 0 0.5rem;font-weight:700;font-size:1.1rem;color:var(--text-primary);">${title}</p>
  <p style="margin:0 0 1.25rem;color:var(--text-secondary);">${text}</p>
  <a href="${href}" style="display:inline-flex;align-items:center;gap:0.5rem;background:#C4A47C;color:#fff;font-weight:700;font-size:0.95rem;padding:0.75rem 2rem;border-radius:12px;text-decoration:none;">
    ${button}
  </a>
</div>
`
}

export function img(src: string, alt: string): string {
  return `<img src="${src}" alt="${alt}" style="width:100%;display:block;border-radius:16px;margin:2rem 0;" loading="lazy" />`
}

export function lead(text: string): string {
  return `<p style="font-size:1.15rem;line-height:1.8;color:var(--text-secondary);margin-bottom:2rem;">${text}</p>`
}

export function note(text: string): string {
  return `<div style="background:var(--bg-hover);border-left:3px solid #C4A47C;border-radius:8px;padding:1rem 1.25rem;margin:2rem 0;font-size:0.95rem;color:var(--text-secondary);">${text}</div>`
}

export const LEGAL_NOTE = note('<strong>Hinweis:</strong> Dieser Artikel ist keine Rechts- oder Steuerberatung. Er zeigt, worauf Fotografen in Deutschland typischerweise achten. Lass Vorlagen für dein Business von einer Anwältin, einem Anwalt oder deiner Steuerberatung prüfen.')

export const PRICES_TABLE = `
<div class="comparison-table">
  <table>
    <thead>
      <tr><th>Plan</th><th>Preis pro Monat</th><th>Speicher</th></tr>
    </thead>
    <tbody>
      <tr><td>Starter</td><td>€17</td><td>20 GB</td></tr>
      <tr><td>Pro</td><td>€35</td><td>1 TB</td></tr>
      <tr><td>Studio</td><td>€49</td><td>2 TB</td></tr>
    </tbody>
  </table>
</div>
<p>Alle Funktionen sind in jedem Plan enthalten, auch die Galerie. Bei jährlicher Zahlung sparst du 10 %. Du kannst 14 Tage kostenlos testen und jederzeit kündigen.</p>
`
