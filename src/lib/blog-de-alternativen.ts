import type { BlogPost } from './blog'
import { cta, img, lead, note, PRICES_TABLE } from './blog-de-shared'

// German "Alternative" posts (December 2026). Competitor facts only from
// marketing/email/FEATURES.md and the sources listed in /vergleich (checked
// 2026-12-04). Do not add competitor prices that are not sourced there.

export const alternativenPosts: BlogPost[] = [
  {
    slug: 'picdrop-alternative-galerie-crm-vertrag-rechnung',
    title: 'picdrop Alternative: Galerie plus Buchung, Vertrag und Rechnung in einem Tool',
    excerpt: 'picdrop ist stark bei Bildauswahl und Feedback. Wenn du aber auch Anfragen, Verträge, Rechnungen und ein Kundenportal brauchst, lohnt sich ein Blick auf Fotonizer.',
    date: '2026-12-10',
    category: 'Vergleich',
    readTime: 6,
    tags: [
      'picdrop Alternative',
      'picdrop vs Fotonizer',
      'Kundengalerie Fotograf',
      'Bildauswahl Kunden',
      'Fotografen Software Deutschland',
      'Online Galerie mit Vertrag und Rechnung',
    ],
    content: `
${lead('picdrop kennt fast jeder Fotograf in Deutschland. Die Bildauswahl ist schnell, das Feedback übersichtlich. Aber spätestens bei Vertrag, Rechnung und Terminplanung brauchst du wieder andere Tools. Genau da setzt Fotonizer an.')}

<h2>Was picdrop gut macht</h2>
<p>Fair bleibt fair: picdrop ist ein durchdachtes Tool aus Deutschland für Bildauswahl und Freigaben. Kunden markieren Favoriten, geben Feedback und laden Bilder herunter. Wenn du <strong>nur</strong> Bilder ausliefern und abstimmen lassen willst, ist picdrop eine gute Wahl.</p>

<h2>Wo es mit einem reinen Galerie-Tool eng wird</h2>
<p>Ein Shooting besteht aus mehr als der Übergabe. Davor liegen Anfrage, Angebot, Vertrag, Anzahlung, Treffpunkt und Absprachen. Mit einem reinen Galerie-Tool läuft das meist so:</p>
${img('/blog/app/funktionen.jpg', 'Fotonizer Seitenleiste mit allen Funktionen von Kunden bis Analytik')}
<ul>
  <li>Anfragen kommen per Mail, Instagram und WhatsApp.</li>
  <li>Der Vertrag ist ein PDF, das ausgedruckt und eingescannt wird.</li>
  <li>Die Rechnung entsteht in Word oder einem extra Rechnungsprogramm.</li>
  <li>Termine stehen in einem eigenen Kalender-Tool.</li>
</ul>
<p>Das sind vier Logins, vier Abos und viele Stellen, an denen etwas verloren geht.</p>

<h2>Fotonizer: die Galerie ist nur ein Teil</h2>
${img('/blog/app/galerie-stile.jpg', 'Sechs Fotonizer Galerie-Stile: Klassisch, Mitternacht, Romantisch, Magazin, Modern, Natur')}
<p>Fotonizer hat alles, was du von einer Kundengalerie erwartest:</p>
<ul>
  <li>Favoriten und Farbmarkierungen (grün, gelb, rot) für die Bildauswahl</li>
  <li>Kommentare direkt am Foto</li>
  <li>ZIP-Download, Einzel-Download oder Download aus</li>
  <li>Wasserzeichen, Ablaufdatum, Passwort und eigenes Gäste-Passwort</li>
  <li>Private Fotos, die nur dein Kunde sieht, nicht die Gäste</li>
  <li>Sets wie „Getting Ready“ oder „Trauung“ und auch Videos</li>
  <li>22 Galerie-Designs und ein Titelbild mit Fokuspunkt</li>
</ul>
<p>Dazu kommt alles, was vor der Galerie passiert: Anfrageformulare, Buchungsseite mit Google-Kalender-Sync, Angebote, Verträge mit Online-Unterschrift, Rechnungen mit automatischer Nummer und ein Kundenportal, in dem dein Kunde alles unter einem Link findet.</p>

<h2>picdrop und Fotonizer im Überblick</h2>
<div class="comparison-table">
  <table>
    <thead><tr><th>Funktion</th><th>picdrop</th><th>Fotonizer</th></tr></thead>
    <tbody>
      <tr><td>Kundengalerie mit Bildauswahl</td><td>✓</td><td>✓</td></tr>
      <tr><td>Favoriten, Kommentare, Download</td><td>✓</td><td>✓</td></tr>
      <tr><td>Anfrageformulare und Pipeline</td><td>–</td><td>✓</td></tr>
      <tr><td>Buchungsseite mit Kalender-Sync</td><td>–</td><td>✓</td></tr>
      <tr><td>Verträge mit Online-Unterschrift</td><td>–</td><td>✓</td></tr>
      <tr><td>Rechnungen (auch §19 UStG)</td><td>–</td><td>✓</td></tr>
      <tr><td>Kundenportal mit Treffpunkt, Wetter, Fragebogen</td><td>–</td><td>✓</td></tr>
    </tbody>
  </table>
</div>
${note('Stand Dezember 2026, nach unserem besten Wissen. picdrop hat seine Tarife 2026 umgestellt. Aktuelle Preise und Funktionen findest du direkt auf picdrop.com.')}

<h2>Was kostet Fotonizer?</h2>
${PRICES_TABLE}

<h2>Für wen lohnt sich der Wechsel?</h2>
<p>Wenn du neben picdrop noch ein Rechnungsprogramm, ein Vertragstool oder Calendly bezahlst, sparst du mit Fotonizer meist Geld und vor allem Zeit. Dein Kunde bekommt außerdem ein einheitliches Erlebnis: ein Link, ein Design, alles auf Deutsch.</p>
${img('/blog/app/kundenportal-mobil.jpg', 'Fotonizer Kundenportal auf dem Handy mit Begrüßung, Vertrag und Galerie')}
<p>Einen ausführlichen Vergleich mit weiteren Tools findest du unter <a href="/vergleich">fotonizer.com/vergleich</a>.</p>

${cta('Teste Fotonizer mit deinem nächsten Shooting', 'Galerie, Buchung, Vertrag und Rechnung in einem Tool. 14 Tage kostenlos, Made in Germany.')}
`,
  },
  {
    slug: 'studio-ninja-alternative-deutschland',
    title: 'Studio Ninja Alternative auf Deutsch: Fotografen-CRM mit Galerie, in Euro',
    excerpt: 'Studio Ninja ist ein beliebtes CRM für Fotografen, aber auf Englisch, in US-Dollar und ohne eigene Kundengalerie. Fotonizer ist die deutsche Alternative mit Galerie inklusive.',
    date: '2026-12-10',
    category: 'Vergleich',
    readTime: 5,
    tags: [
      'Studio Ninja Alternative',
      'Studio Ninja Deutsch',
      'CRM für Fotografen',
      'Fotografen Software Deutschland',
      'Studio Software Fotograf',
    ],
    content: `
${lead('Studio Ninja wurde speziell für Fotografen gebaut und ist seit Jahren am Markt. Für Fotografen in Deutschland gibt es aber ein paar Stolpersteine: Sprache, Währung und die fehlende Galerie.')}

<h2>Was Studio Ninja gut macht</h2>
<p>Studio Ninja hat viele Vorlagen für typische Hochzeitsabläufe, Workflows mit Aufgaben und Erinnerungen und eine übersichtliche Lead-Verwaltung. Wer auf Englisch arbeitet und internationale Kunden hat, ist dort gut aufgehoben.</p>

<h2>Die Stolpersteine in Deutschland</h2>
<ul>
  <li><strong>Preise in US-Dollar:</strong> laut Drittanbietern ab ca. $16 pro Monat. Dein Monatspreis schwankt mit dem Wechselkurs.</li>
  <li><strong>Keine eigene Kundengalerie:</strong> Für die Bildübergabe brauchst du ein zweites Tool und ein zweites Abo.</li>
  <li><strong>Kundenkommunikation:</strong> Deine Paare sollen Vertrag, Fragebogen und Rechnung auf Deutsch bekommen, im Stil deines Studios.</li>
</ul>
${img('/blog/app/vertraege.jpg', 'Fotonizer Vertragsübersicht mit gesendeten und unterschriebenen Verträgen')}

<h2>Fotonizer: CRM und Galerie aus einem Guss</h2>
${img('/blog/app/pipeline.jpg', 'Fotonizer Projekt-Pipeline von der Anfrage bis zur Bearbeitung')}
<p>Fotonizer verbindet beides:</p>
<ul>
  <li><strong>CRM:</strong> Kunden, Projekte, Pipeline von „Anfrage“ bis „gebucht“, Inbox für alle Gespräche</li>
  <li><strong>Buchung:</strong> Buchungstypen mit Preis und Dauer, eigene Buchungsseite, Google-Kalender-Sync</li>
  <li><strong>Dokumente:</strong> Angebote, Verträge mit Online-Unterschrift, Rechnungen mit §19-UStG-Hinweis</li>
  <li><strong>Automationen:</strong> Erinnerungen 7 und 2 Tage vor dem Shooting, geplante Mails, Warnung vor Galerie-Ablauf</li>
  <li><strong>Galerie:</strong> Favoriten, Farbmarkierungen, Kommentare, ZIP-Download, Wasserzeichen, Gäste-Passwort</li>
  <li><strong>Kundenportal:</strong> ein Link mit Vertrag, Timeline, Treffpunkt, Wetter, Fragebogen, Rechnung und Galerie</li>
</ul>
<p>Die Oberfläche gibt es auf Deutsch und Englisch, die Server stehen in der EU, und du zahlst in Euro.</p>

<h2>Preise</h2>
${PRICES_TABLE}
${note('Angaben zu Studio Ninja nach Drittquellen (outmano.com, softwareworld.co), Stand Dezember 2026. Prüfe aktuelle Preise direkt beim Anbieter.')}

<p>Mehr Tools im direkten Vergleich: <a href="/vergleich">fotonizer.com/vergleich</a>.</p>
${img('/blog/app/funktionen.jpg', 'Fotonizer Seitenleiste mit allen Funktionen von Kunden bis Analytik')}

${cta('Deine Alternative zu Studio Ninja', 'CRM, Verträge, Rechnungen und Galerie auf Deutsch, in Euro. 14 Tage kostenlos testen.')}
`,
  },
  {
    slug: 'honeybook-alternative-deutschland',
    title: 'HoneyBook Alternative für Deutschland: DSGVO-konform, auf Deutsch, in Euro',
    excerpt: 'HoneyBook ist in den USA beliebt, aber für Fotografen in Deutschland schwer nutzbar: US-Dollar, englische Oberfläche und Server in den USA. So sieht die deutsche Alternative aus.',
    date: '2026-12-10',
    category: 'Vergleich',
    readTime: 5,
    tags: [
      'HoneyBook Alternative',
      'HoneyBook Alternative Deutschland',
      'HoneyBook Deutsch',
      'CRM für Fotografen DSGVO',
      'Fotografen Software Europa',
    ],
    content: `
${lead('Wer auf Instagram amerikanischen Fotografen folgt, stößt früher oder später auf HoneyBook. Die Idee ist gut: Anfragen, Verträge, Rechnungen und Zahlungen an einem Ort. Für Deutschland passt das Tool aber nur bedingt.')}

<h2>Was HoneyBook gut macht</h2>
<p>HoneyBook hat eine sehr ausgereifte Zahlungsabwicklung und starke Projekt-Workflows. Für Fotografen in Nordamerika ist es eines der bekanntesten Tools.</p>

<h2>Warum es in Deutschland hakt</h2>
<ul>
  <li><strong>Ausrichtung auf den US-Markt:</strong> Preise in US-Dollar (ab $29 pro Monat bei jährlicher Zahlung, laut honeybook.com), Oberfläche und Vorlagen auf Englisch.</li>
  <li><strong>Datenschutz:</strong> Deine Kundendaten liegen bei einem US-Anbieter. Für viele deutsche Paare ist „Server in der EU“ ein echtes Argument.</li>
  <li><strong>Deutsche Rechnungen:</strong> Kleinunternehmerregelung nach §19 UStG, deutsche Rechnungsnummern und Formulierungen musst du selbst nachbauen.</li>
  <li><strong>Keine Kundengalerie:</strong> Für die Bildübergabe brauchst du ein weiteres Tool.</li>
</ul>
${img('/blog/app/rechnungen.jpg', 'Fotonizer Rechnungsübersicht mit bezahlten, offenen und überfälligen Rechnungen')}

<h2>Fotonizer: die europäische Antwort</h2>
${img('/blog/app/funktionen.jpg', 'Fotonizer Seitenleiste mit allen Funktionen von Kunden bis Analytik')}
<p>Fotonizer wird in Berlin von einem Hochzeitsfotografen entwickelt. Die Server stehen in der EU, die Oberfläche ist auf Deutsch, die Preise sind in Euro. Und die Galerie ist inklusive.</p>
<div class="comparison-table">
  <table>
    <thead><tr><th></th><th>HoneyBook</th><th>Fotonizer</th></tr></thead>
    <tbody>
      <tr><td>Sprache</td><td>Englisch</td><td>Deutsch und Englisch</td></tr>
      <tr><td>Währung</td><td>US-Dollar</td><td>Euro</td></tr>
      <tr><td>Anbieter</td><td>USA</td><td>Deutschland, Server in der EU</td></tr>
      <tr><td>Verträge mit E-Signatur</td><td>✓</td><td>✓</td></tr>
      <tr><td>Rechnungen mit §19 UStG</td><td>–</td><td>✓</td></tr>
      <tr><td>Kundengalerie</td><td>–</td><td>✓ inklusive</td></tr>
      <tr><td>Online-Kartenzahlung für Kunden</td><td>✓</td><td>– (Überweisung)</td></tr>
    </tbody>
  </table>
</div>
<p>Ehrlich gesagt: Wenn du Kartenzahlungen direkt im Tool brauchst, ist HoneyBook dort weiter. In Fotonizer bezahlen deine Kunden per Überweisung. Für die meisten Fotografen in Deutschland ist das ohnehin der Standard.</p>

<h2>Preise</h2>
${img('/blog/app/kundenportal-mobil.jpg', 'Fotonizer Kundenportal auf dem Handy mit Begrüßung, Vertrag und Galerie')}
${PRICES_TABLE}
${note('HoneyBook-Preise laut honeybook.com/pricing (US-Version), Stand Dezember 2026.')}

${cta('Die HoneyBook-Idee, gebaut für Deutschland', 'Anfragen, Verträge, Rechnungen und Galerie in einem Tool. Server in der EU. 14 Tage kostenlos.')}
`,
  },
  {
    slug: 'pixieset-alternative-dsgvo-deutsch',
    title: 'Pixieset Alternative mit DSGVO und deutscher Oberfläche',
    excerpt: 'Pixieset hat schöne Galerien, aber eine englische Oberfläche für deine Kunden, Preise in US-Dollar und einen Anbieter aus Kanada. Darauf solltest du als Fotograf in Deutschland achten.',
    date: '2026-12-10',
    category: 'Vergleich',
    readTime: 5,
    tags: [
      'Pixieset Alternative',
      'Pixieset DSGVO',
      'Pixieset Deutsch',
      'Kundengalerie DSGVO',
      'Online Galerie Fotograf Deutschland',
    ],
    content: `
${lead('Pixieset ist für viele Fotografen die erste Online-Galerie. Die Galerien sehen gut aus, der Print-Shop ist stark. Trotzdem wechseln viele Fotografen in Deutschland, und meistens aus denselben drei Gründen.')}

<h2>1. Deine Kunden sollen Deutsch lesen</h2>
<p>Deine Paare bekommen Benachrichtigungen, Buttons und Hinweise. In Fotonizer ist alles auf Deutsch, von der Passwortseite bis zur Download-Mail. Das wirkt professioneller und spart Rückfragen.</p>
${img('/blog/app/galerie-mobil.jpg', 'Fotonizer Kundengalerien auf dem Handy in verschiedenen Stilen')}

<h2>2. Datenschutz: wo liegen die Fotos?</h2>
<p>Hochzeitsfotos zeigen Gäste, Kinder und private Momente. Pixieset ist ein Anbieter aus Kanada. Bei Fotonizer liegen deine Kundendaten und Fotos auf Servern in der EU. Das kannst du deinen Paaren in einem Satz erklären, und es nimmt vielen ein ungutes Gefühl.</p>
${img('/blog/app/galerie-passwort.jpg', 'Passwortgeschützte Fotonizer Galerie auf Laptop und Handy')}

<h2>3. Galerie allein reicht nicht</h2>
<p>Pixieset hat zwar auch Studio-Funktionen, aber die Galerie und der Rest werden getrennt abgerechnet (Galerie ab $8 pro Monat bei jährlicher Zahlung, laut pixieset.com). In Fotonizer ist alles in einem Preis: Galerie, Buchung, Verträge, Rechnungen und Kundenportal.</p>

${img('/blog/app/funktionen.jpg', 'Fotonizer Seitenleiste mit allen Funktionen von Kunden bis Analytik')}

<h2>Was die Fotonizer-Galerie kann</h2>
<ul>
  <li>Fotos ohne Beschnitt, 22 Designs, Titelbild mit Fokuspunkt</li>
  <li>Favoriten, Farbmarkierungen und Kommentare für die Bildauswahl</li>
  <li>Kunden-Passwort und Gäste-Passwort, private Fotos nur für das Paar</li>
  <li>ZIP-Download, der auch große Hochzeiten in Teilen verschickt</li>
  <li>Wasserzeichen, Ablaufdatum und Download-Protokoll pro Foto</li>
  <li>Videos (MP4, MOV) und HEIC-Fotos</li>
  <li>Öffnet über ein CDN in Sekundenbruchteilen, auch auf dem Handy</li>
</ul>
${img('/blog/app/galerie-stile.jpg', 'Sechs Fotonizer Galerie-Stile: Klassisch, Mitternacht, Romantisch, Magazin, Modern, Natur')}

<h2>Preise</h2>
${PRICES_TABLE}
${note('Pixieset-Preise laut pixieset.com/pricing, Stand Dezember 2026. Mehr Tools im Vergleich: <a href="/vergleich">fotonizer.com/vergleich</a>. Wie Allan selbst von Pixieset gewechselt ist, liest du <a href="/blog/why-i-stopped-using-pixieset-after-3-years">hier</a>.')}

${cta('Galerie auf Deutsch, Server in der EU', 'Und dazu Buchung, Verträge und Rechnungen. 14 Tage kostenlos testen.')}
`,
  },
]
