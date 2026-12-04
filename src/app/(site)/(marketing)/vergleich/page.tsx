/*
 * SOURCES (checked 2026-12-04). Re-verify anything older than 3 months before changing claims.
 * Vendor pages (read directly):
 * - HoneyBook https://www.honeybook.com/pricing — Starter/Essentials/Premium $29/$49/$109 per month billed annually (US version, USD);
 *   "currently available for business owners in the U.S., Canada, UK and Australia" (Germany on waitlist);
 *   (US company; US version of the site) galleries only via Pic-Time integration; contracts, invoices, client portal from Starter; scheduler + automations from Essentials.
 * - Dubsado https://www.dubsado.com/pricing — Starter $335/yr, Premier $525/yr, "All prices are in USD";
 *   scheduling + automated workflows Premier only; 21-day free trial; no gallery feature listed; footer "Made with 💛 in California".
 * - Pixieset https://pixieset.com/pricing/ — Client Gallery: Free, Basic $8/mo billed annually ($10 monthly) … Ultimate $40;
 *   Studio Manager (CRM) is a separate product / Suite bundle; German listed in the language selector.
 * - ShootProof https://www.shootproof.com/pricing/ — Free, Starter $8.33/mo billed annually ($9.99 monthly) … Premium $50;
 *   invoices + e-sign contracts from Starter; online booking "$6.99/mo" add-on; 14-day free trial.
 * Third-party sources (vendor page not retrievable by fetch on that day):
 * - Studio Ninja: Starter $16, Pro $27, Master $40 per month, 7-day trial — outmano.com/tools/studio-ninja/pricing, softwareworld.co
 * - VSCO Workspace (formerly Táve): sold in VSCO One, $499.99/yr, includes client galleries — allio.co/best-crm-for-photographers, pixally.com/compare/vsco-workspace
 * - Pic-Time: Free, Beginner $7, Professional $21, Advanced $42 per month billed yearly; galleries + print store — picflow.com/compare/client-gallery/pic-time
 */
import Link from 'next/link'
import { ArrowRight, Check, Minus, X as XIcon, Shield, Globe, CheckCircle2 } from 'lucide-react'

export const metadata = {
  title: 'Fotonizer im Vergleich: HoneyBook, Dubsado, Pixieset & Co. | Fotonizer',
  description:
    'Ehrlicher Vergleich von Fotonizer mit HoneyBook, Dubsado, Studio Ninja, VSCO Workspace (Táve), Pixieset, ShootProof und Pic-Time. CRM und Kundengalerie in einem Tool, auf Deutsch, in Euro.',
  alternates: { canonical: '/vergleich' },
}

const GOLD = '#A8845C'
const INK = '#1A1510'
const MUTED = 'rgba(0,0,0,0.52)'

type Cell = { v: 'yes' | 'no' | 'part' | 'na'; t: string; src?: 3 }

const COLS = ['Fotonizer', 'HoneyBook', 'Dubsado', 'Studio Ninja', 'VSCO Workspace (Táve)', 'Pixieset', 'ShootProof', 'Pic-Time'] as const

const ROWS: { label: string; cells: Cell[] }[] = [
  {
    label: 'Art des Tools',
    cells: [
      { v: 'yes', t: 'CRM + Galerie in einem' },
      { v: 'na', t: 'CRM' },
      { v: 'na', t: 'CRM' },
      { v: 'na', t: 'CRM', src: 3 },
      { v: 'na', t: 'CRM, im Paket VSCO One', src: 3 },
      { v: 'na', t: 'Galerie, CRM als eigenes Produkt' },
      { v: 'na', t: 'Galerie' },
      { v: 'na', t: 'Galerie & Print-Shop', src: 3 },
    ],
  },
  {
    label: 'Kundengalerien inklusive',
    cells: [
      { v: 'yes', t: 'Ja, bis 2 TB' },
      { v: 'no', t: 'Nur per Integration (z. B. Pic-Time)' },
      { v: 'na', t: 'Laut Anbieter nicht angegeben' },
      { v: 'na', t: 'Nicht verifiziert' },
      { v: 'yes', t: 'Ja, in VSCO One', src: 3 },
      { v: 'yes', t: 'Ja' },
      { v: 'yes', t: 'Ja' },
      { v: 'yes', t: 'Ja', src: 3 },
    ],
  },
  {
    label: 'Verträge mit E-Signatur & Rechnungen',
    cells: [
      { v: 'yes', t: 'Ja, in allen Tarifen' },
      { v: 'yes', t: 'Ja, ab Starter' },
      { v: 'yes', t: 'Ja' },
      { v: 'yes', t: 'Ja', src: 3 },
      { v: 'yes', t: 'Ja', src: 3 },
      { v: 'part', t: 'Über Studio Manager (separat)' },
      { v: 'yes', t: 'Ja, ab Starter' },
      { v: 'na', t: 'Nicht verifiziert' },
    ],
  },
  {
    label: 'Online-Buchung & Automationen',
    cells: [
      { v: 'yes', t: 'Ja, in allen Tarifen' },
      { v: 'part', t: 'Ab Essentials ($49)' },
      { v: 'part', t: 'Nur im Premier-Tarif' },
      { v: 'part', t: 'Ab Pro', src: 3 },
      { v: 'yes', t: 'Ja', src: 3 },
      { v: 'part', t: 'Über Studio Manager (separat)' },
      { v: 'part', t: 'Buchung als Add-on ($6.99/Monat)' },
      { v: 'na', t: 'Nicht verifiziert' },
    ],
  },
  {
    label: 'Firmensitz, Server & DSGVO',
    cells: [
      { v: 'yes', t: 'Deutschland · Server in der EU · DSGVO-konform' },
      { v: 'na', t: 'USA' },
      { v: 'na', t: 'USA (Kalifornien)' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
    ],
  },
  {
    label: 'In Deutschland nutzbar, Oberfläche auf Deutsch',
    cells: [
      { v: 'yes', t: 'Ja, für den DACH-Markt gebaut' },
      { v: 'no', t: 'Nein: nur USA, Kanada, UK, Australien' },
      { v: 'na', t: 'Deutsch nicht angegeben' },
      { v: 'na', t: 'Deutsch nicht angegeben' },
      { v: 'na', t: 'Deutsch nicht angegeben' },
      { v: 'yes', t: 'Deutsch wählbar' },
      { v: 'na', t: 'Deutsch nicht angegeben' },
      { v: 'na', t: 'Nicht verifiziert' },
    ],
  },
  {
    label: 'Kleinunternehmer-Rechnung (§19 UStG)',
    cells: [
      { v: 'yes', t: 'Ja, eingebaut' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
      { v: 'na', t: '–' },
    ],
  },
  {
    label: 'Einstiegspreis',
    cells: [
      { v: 'yes', t: '€17 / Monat, inkl. Galerie' },
      { v: 'na', t: '$29 / Monat (jährlich, USD)' },
      { v: 'na', t: '$335 / Jahr (USD)' },
      { v: 'na', t: 'ca. $16 / Monat (USD)', src: 3 },
      { v: 'na', t: 'ca. $499.99 / Jahr (USD)', src: 3 },
      { v: 'na', t: 'Galerie: Free oder ab $8 / Monat (jährlich)' },
      { v: 'na', t: 'Free oder ab $8.33 / Monat (jährlich)' },
      { v: 'na', t: 'Free oder ab ca. $7 / Monat (jährlich)', src: 3 },
    ],
  },
  {
    label: 'Kostenlos testen',
    cells: [
      { v: 'yes', t: '14 Tage' },
      { v: 'yes', t: 'Ja' },
      { v: 'yes', t: '21 Tage' },
      { v: 'yes', t: '7 Tage', src: 3 },
      { v: 'yes', t: '30 Tage risikofrei', src: 3 },
      { v: 'yes', t: 'Free-Plan' },
      { v: 'yes', t: '14 Tage / Free-Plan' },
      { v: 'yes', t: 'Free-Plan', src: 3 },
    ],
  },
]

const STRENGTHS = [
  { name: 'HoneyBook', text: 'Sehr ausgereifte Zahlungsabwicklung und Projekt-Workflows, wenn du in den USA, Kanada, UK oder Australien arbeitest.' },
  { name: 'Dubsado', text: 'Extrem flexible Formulare und Workflows für alle, die gern jedes Detail selbst bauen.' },
  { name: 'Studio Ninja & VSCO Workspace', text: 'Lange am Markt, speziell für Fotografen, mit vielen Vorlagen für Hochzeitsabläufe.' },
  { name: 'Pixieset, ShootProof & Pic-Time', text: 'Starke Galerien und Print-Shops. Wer nur Bilder ausliefern will, ist dort gut aufgehoben.' },
]

const SHOWCASE = [
  { img: '/email/hero.jpg', label: 'Kundengalerie', h: 'Galerien, bei denen deine Kunden „Wow“ sagen.', p: 'Großes Titelbild, Fotos ohne Beschnitt und fertige Galerie-Stile, auf dem Laptop genauso wie auf dem Handy. Dank CDN öffnet die Galerie in Sekundenbruchteilen.' },
  { img: '/email/grid.jpg', label: 'Auswahl & Download', h: 'Favoriten, Kommentare, ZIP.', p: 'Deine Kunden markieren Favoriten und Farben für die Bildauswahl, kommentieren Fotos und laden alles als ZIP. Du steuerst Downloads, Wasserzeichen und Ablaufdatum.' },
  { img: '/email/phones.jpg', label: 'Kundenportal', h: 'Ein Link. Alles für deinen Kunden.', p: 'Ablauf, Vertrag zum Online-Unterschreiben, Rechnung, Fragebogen, Moodboard und am Ende die Galerie. Perfekt auf dem Handy, ganz ohne App.' },
  { img: '/email/booking.jpg', label: 'Online-Buchung', h: 'Kunden buchen selbst.', p: 'Deine eigene Buchungsseite mit Leistungen, Preisen und freien Zeiten, synchron mit Google Kalender.' },
]

function Mark({ v }: { v: Cell['v'] }) {
  if (v === 'yes') return <Check size={15} color="#2A9B68" strokeWidth={3} style={{ flexShrink: 0, marginTop: 2 }} />
  if (v === 'no') return <XIcon size={15} color="#C43B2C" strokeWidth={3} style={{ flexShrink: 0, marginTop: 2 }} />
  if (v === 'part') return <Minus size={15} color="#C08A2E" strokeWidth={3} style={{ flexShrink: 0, marginTop: 2 }} />
  return null
}

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.30)',
  backdropFilter: 'blur(28px)',
  WebkitBackdropFilter: 'blur(28px)',
  borderTop: '1px solid rgba(255,255,255,0.55)',
  borderBottom: '1px solid rgba(255,255,255,0.35)',
}

const card: React.CSSProperties = {
  background: 'rgba(255,255,255,0.55)',
  border: '1px solid rgba(255,255,255,0.85)',
  borderRadius: 20,
  boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
}

const label: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: GOLD, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 16 }
const h2: React.CSSProperties = { fontSize: 'clamp(1.9rem, 4vw, 2.8rem)', fontWeight: 900, color: INK, letterSpacing: '-0.035em', lineHeight: 1.1 }

export default function VergleichPage() {
  return (
    <div className="vg" style={{ position: 'relative', minHeight: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif', color: INK }}>
      <style>{`
        .vg { --text-primary: #1A1510; color: #1A1510; }
        .vg h1, .vg h2, .vg h3 { color: #1A1510; }
        .vg-pad { padding-left: 48px; padding-right: 48px; }
        .vg-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
        .vg-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; }
        .vg-show { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; }
        .vg-show.rev > :first-child { order: 2; }
        .vg-table { border-collapse: separate; border-spacing: 0; min-width: 1100px; width: 100%; }
        .vg-table th, .vg-table td { padding: 14px 14px; text-align: left; vertical-align: top; font-size: 13.5px; border-bottom: 1px solid rgba(0,0,0,0.06); }
        .vg-table th:first-child, .vg-table td:first-child { position: sticky; left: 0; background: #F4EFE8; z-index: 1; min-width: 190px; font-weight: 700; }
        .vg-table .fz { background: rgba(168,132,92,0.10); }
        @media (max-width: 820px) {
          .vg-pad { padding-left: 20px; padding-right: 20px; }
          .vg-3, .vg-2, .vg-show { grid-template-columns: 1fr; gap: 28px; }
          .vg-show.rev > :first-child { order: 0; }
          .vg-hide-sm { display: none !important; }
          .vg-table th:first-child, .vg-table td:first-child { min-width: 140px; }
        }
      `}</style>

      {/* Background, same as landing page */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #f0ebe3 0%, #e8e0d5 30%, #ddd5c8 60%, #e6dfd8 100%)' }} />
        <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '60%', height: '60%', background: 'radial-gradient(circle, rgba(196,164,124,0.25) 0%, transparent 70%)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-10%', width: '55%', height: '55%', background: 'radial-gradient(circle, rgba(168,185,210,0.20) 0%, transparent 70%)', borderRadius: '50%' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* NAV */}
        <nav style={{ position: 'sticky', top: 0, zIndex: 100 }}>
          <div className="vg-pad" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64, background: 'rgba(255,255,255,0.52)', backdropFilter: 'blur(32px)', WebkitBackdropFilter: 'blur(32px)', borderBottom: '1px solid rgba(255,255,255,0.65)', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-light.jpg" alt="Fotonizer" style={{ width: 30, height: 30, borderRadius: 9, objectFit: 'cover', display: 'block' }} />
              <span style={{ fontSize: 17, fontWeight: 800, color: INK, letterSpacing: '-0.03em' }}>Fotonizer</span>
            </Link>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <Link href="/#pricing" className="vg-hide-sm" style={{ fontSize: 14, fontWeight: 500, color: 'rgba(0,0,0,0.48)', textDecoration: 'none' }}>Preise</Link>
              <Link href="/login" className="vg-hide-sm" style={{ fontSize: 14, fontWeight: 500, color: 'rgba(0,0,0,0.48)', textDecoration: 'none' }}>Anmelden</Link>
              <Link href="/signup" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 12, background: GOLD, fontSize: 13.5, fontWeight: 700, color: '#FFF', textDecoration: 'none', boxShadow: '0 4px 16px rgba(168,132,92,0.35)' }}>
                14 Tage testen <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </nav>

        {/* HERO */}
        <section className="vg-pad" style={{ maxWidth: 1000, margin: '0 auto', paddingTop: 96, paddingBottom: 72, textAlign: 'center' }}>
          <p style={label}>Made in Germany · Server in der EU · DSGVO-konform</p>
          <h1 style={{ fontSize: 'clamp(2.4rem, 5.5vw, 4.4rem)', fontWeight: 900, letterSpacing: '-0.045em', lineHeight: 1.05, marginBottom: 24 }}>
            Ein Tool statt zwei.<br />
            <span style={{ background: 'linear-gradient(135deg, #A8845C 0%, #C4A47C 50%, #8A6A3C 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Auf Deutsch. In Euro.
            </span>
          </h1>
          <p style={{ fontSize: 18, color: MUTED, lineHeight: 1.65, maxWidth: 640, margin: '0 auto 40px' }}>
            Die meisten Fotografen bezahlen ein CRM <em>und</em> eine Galerie-Plattform, oft aus den USA und in Dollar.
            Hier siehst du ehrlich, wie sich Fotonizer gegen HoneyBook, Dubsado, Studio Ninja, VSCO Workspace, Pixieset, ShootProof und Pic-Time schlägt.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/signup" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 30px', borderRadius: 14, background: GOLD, fontSize: 15, fontWeight: 700, color: '#FFF', textDecoration: 'none', boxShadow: '0 8px 28px rgba(168,132,92,0.40)' }}>
              14 Tage kostenlos testen <ArrowRight size={16} />
            </Link>
            <a href="#tabelle" style={{ padding: '14px 28px', borderRadius: 14, background: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.85)', fontSize: 15, fontWeight: 600, color: 'rgba(0,0,0,0.58)', textDecoration: 'none' }}>
              Zur Vergleichstabelle
            </a>
          </div>
        </section>

        {/* 3 REASONS */}
        <section style={{ ...glass, padding: '72px 0' }}>
          <div className="vg-pad" style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div className="vg-3">
              {[
                { h: 'Alles in einem', p: 'Anfragen, Buchung, Angebote, Verträge, Rechnungen, Kundenportal und Galerien. Ein Login, ein Abo, eine Kundenakte.' },
                { h: 'Aus Deutschland, Server in der EU', p: 'Entwickelt in Berlin, gehostet in der EU, DSGVO-konform. Oberfläche auf Deutsch, Preise in Euro, Rechnungen mit §19-UStG-Hinweis für Kleinunternehmer.' },
                { h: 'Galerie inklusive', p: 'Keine zweite Galerie-Plattform nötig: 20 GB im Starter, 1 TB im Pro, 2 TB im Studio-Tarif.' },
              ].map(c => (
                <div key={c.h} style={{ ...card, padding: 28 }}>
                  <CheckCircle2 size={22} color={GOLD} />
                  <h3 style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em', margin: '14px 0 8px' }}>{c.h}</h3>
                  <p style={{ fontSize: 15, color: MUTED, lineHeight: 1.6 }}>{c.p}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TABLE */}
        <section id="tabelle" style={{ padding: '96px 0 72px' }}>
          <div className="vg-pad" style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
              <p style={label}>Die Tabelle</p>
              <h2 style={h2}>Fotonizer vs. die bekannten Tools</h2>
              <p style={{ fontSize: 15, color: MUTED, marginTop: 14 }}>Auf dem Handy seitlich wischen.</p>
            </div>
            <div style={{ ...card, overflowX: 'auto', padding: 0 }}>
              <table className="vg-table">
                <thead>
                  <tr>
                    <th style={{ fontSize: 12, color: 'rgba(0,0,0,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Kriterium</th>
                    {COLS.map((c, i) => (
                      <th key={c} className={i === 0 ? 'fz' : undefined} style={{ fontWeight: 800, fontSize: 14, color: i === 0 ? GOLD : INK, minWidth: 130 }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(r => (
                    <tr key={r.label}>
                      <td>{r.label}</td>
                      {r.cells.map((c, i) => (
                        <td key={i} className={i === 0 ? 'fz' : undefined} style={{ color: i === 0 ? INK : 'rgba(0,0,0,0.66)', fontWeight: i === 0 ? 700 : 400 }}>
                          <span style={{ display: 'flex', gap: 6 }}>
                            <Mark v={c.v} />
                            <span>{c.t}{c.src ? <sup style={{ color: GOLD }}>*</sup> : null}</span>
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: 12.5, color: 'rgba(0,0,0,0.45)', lineHeight: 1.6, marginTop: 18, maxWidth: 900 }}>
              Stand: 4. Dezember 2026. Angaben laut den Preis- und Funktionsseiten der Anbieter; Preise der Mitbewerber in US-Dollar, wie dort angegeben.
              <sup style={{ color: GOLD }}>*</sup> Die Anbieterseite war am Stichtag nicht abrufbar; Angabe laut unabhängigen Vergleichsseiten.
              „–“ bzw. „nicht angegeben“ heißt: Wir haben dazu keine verlässliche Angabe gefunden, nicht dass es die Funktion nicht gibt.
              Preise und Funktionen ändern sich, bitte prüfe sie vor einer Entscheidung beim jeweiligen Anbieter. Alle Marken gehören ihren Inhabern.
              Fehler entdeckt? Schreib uns, wir korrigieren es sofort.
            </p>
          </div>
        </section>

        {/* SHOWCASE */}
        <section style={{ ...glass, padding: '96px 0' }}>
          <div className="vg-pad" style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 96 }}>
            <div style={{ textAlign: 'center' }}>
              <p style={label}>Echte Screenshots</p>
              <h2 style={h2}>So sieht Fotonizer wirklich aus.</h2>
            </div>
            {SHOWCASE.map((s, i) => (
              <div key={s.label} className={`vg-show${i % 2 ? ' rev' : ''}`}>
                <div>
                  <p style={label}>{s.label}</p>
                  <h3 style={{ ...h2, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: 16 }}>{s.h}</h3>
                  <p style={{ fontSize: 16.5, color: MUTED, lineHeight: 1.65 }}>{s.p}</p>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.img} alt={`Fotonizer ${s.label}`} loading="lazy" style={{ width: '100%', borderRadius: 18, display: 'block' }} />
              </div>
            ))}
          </div>
        </section>

        {/* FAIRNESS */}
        <section style={{ padding: '96px 0' }}>
          <div className="vg-pad" style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 44 }}>
              <p style={label}>Fair bleiben</p>
              <h2 style={h2}>Was die anderen gut machen.</h2>
              <p style={{ fontSize: 16.5, color: MUTED, lineHeight: 1.65, maxWidth: 640, margin: '16px auto 0' }}>
                Jedes dieser Tools hat seine Fans, zu Recht. Fotonizer ist für Fotografen gemacht, die alles an einem Ort wollen und im deutschsprachigen Raum arbeiten.
              </p>
            </div>
            <div className="vg-2">
              {STRENGTHS.map(s => (
                <div key={s.name} style={{ ...card, padding: 26 }}>
                  <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{s.name}</h3>
                  <p style={{ fontSize: 15, color: MUTED, lineHeight: 1.6 }}>{s.text}</p>
                </div>
              ))}
            </div>
            <div style={{ ...card, padding: 26, marginTop: 18, background: 'rgba(255,255,255,0.4)' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>Und ehrlich gesagt: Was Fotonizer (noch) nicht kann</h3>
              <p style={{ fontSize: 15, color: MUTED, lineHeight: 1.6 }}>
                Kunden bezahlen Rechnungen und Shop-Bestellungen bei uns per Überweisung, Online-Kartenzahlung gibt es noch nicht.
                Und es gibt keine eigene App im App Store; Fotonizer läuft im Browser auf Computer, Tablet und Handy.
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section style={{ ...glass, padding: '96px 0 110px' }}>
          <div className="vg-pad" style={{ maxWidth: 740, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={{ ...h2, marginBottom: 18 }}>Teste es mit deinem nächsten Kunden.</h2>
            <p style={{ fontSize: 17, color: MUTED, marginBottom: 10 }}>Starter €17, Pro €29,99, Studio €69 pro Monat. Jährlich rund 20 % günstiger.</p>
            <p style={{ fontSize: 17, color: MUTED, marginBottom: 36 }}>14 Tage kostenlos, jederzeit kündbar.</p>
            <Link href="/signup" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 36px', borderRadius: 14, background: GOLD, fontSize: 15.5, fontWeight: 700, color: '#FFF', textDecoration: 'none', boxShadow: '0 8px 28px rgba(168,132,92,0.40)' }}>
              14 Tage kostenlos starten <ArrowRight size={16} />
            </Link>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 32, flexWrap: 'wrap' }}>
              {[{ I: CheckCircle2, t: '14 Tage kostenlos' }, { I: Shield, t: 'DSGVO-konform, Server in der EU' }, { I: Globe, t: 'Made in Germany' }].map(({ I, t }) => (
                <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'rgba(0,0,0,0.45)' }}><I size={14} color={GOLD} />{t}</span>
              ))}
            </div>
          </div>
        </section>

        <footer className="vg-pad" style={{ padding: '36px 0', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
            {[['Startseite', '/'], ['Blog', '/blog'], ['Impressum', '/impressum'], ['Datenschutz', '/datenschutz'], ['AGB', '/agb']].map(([l, h]) => (
              <Link key={h} href={h} style={{ fontSize: 13, color: 'rgba(0,0,0,0.4)', textDecoration: 'none' }}>{l}</Link>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'rgba(0,0,0,0.3)', marginTop: 14 }}>© {new Date().getFullYear()} Fotonizer</p>
        </footer>
      </div>
    </div>
  )
}
