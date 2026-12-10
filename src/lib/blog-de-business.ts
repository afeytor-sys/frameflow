import type { BlogPost } from './blog'
import { cta, img, lead, note, PRICES_TABLE } from './blog-de-shared'

// German category and business posts (December 2026). Fotonizer features only
// from marketing/email/FEATURES.md.

export const businessPosts: BlogPost[] = [
  {
    slug: 'crm-fuer-fotografen',
    title: 'CRM für Fotografen: Anfragen, Kunden und Projekte an einem Ort',
    excerpt: 'Was ein CRM für Fotografen können muss, wann sich eins lohnt und warum ein CRM mit eigener Galerie dir ein zweites Tool spart.',
    date: '2026-12-10',
    category: 'Studio Management',
    readTime: 6,
    tags: [
      'CRM für Fotografen',
      'Fotografen CRM',
      'Kundenverwaltung Fotograf',
      'Studioverwaltung Fotograf',
      'Software für Fotografen',
    ],
    content: `
${lead('Solange du fünf Shootings im Jahr hast, reicht eine Excel-Liste. Ab zwanzig wird es eng: Wer hat angefragt, wer hat den Vertrag noch nicht unterschrieben, wessen Galerie läuft nächste Woche ab? Dafür gibt es ein CRM.')}

<h2>Was ist ein CRM?</h2>
<p>CRM steht für Customer Relationship Management, also Kundenverwaltung. Für Fotografen heißt das: Jede Anfrage, jeder Kunde und jedes Shooting hat einen festen Platz, und du siehst auf einen Blick, was als Nächstes zu tun ist.</p>
${img('/blog/app/kunden.jpg', 'Fotonizer Kundenliste mit Shooting-Datum, Typ und Status')}

<h2>Woran du ein gutes Fotografen-CRM erkennst</h2>
<ul>
  <li><strong>Anfragen kommen automatisch rein:</strong> über ein Formular auf deiner Website, nicht per Copy-Paste aus Instagram.</li>
  <li><strong>Pipeline:</strong> Jede Anfrage hat einen Status, von „neu“ über „Angebot verschickt“ bis „gebucht“.</li>
  <li><strong>Projekte:</strong> Pro Shooting liegen Buchung, Vertrag, Rechnung, Fragebogen, Mails und Notizen zusammen.</li>
  <li><strong>Vorlagen:</strong> Mails, Verträge und Fragebögen schreibst du einmal und nutzt sie immer wieder.</li>
  <li><strong>Automationen:</strong> Erinnerungen vor dem Shooting gehen von selbst raus.</li>
  <li><strong>Kundenportal:</strong> Dein Kunde sieht alles unter einem Link.</li>
</ul>
${img('/blog/app/funktionen.jpg', 'Fotonizer Seitenleiste mit allen Funktionen von Kunden bis Analytik')}

<h2>Der blinde Fleck vieler CRMs: die Galerie</h2>
<p>Die meisten CRMs für Fotografen hören auf, wenn das Shooting vorbei ist. Für die Bildübergabe brauchst du dann ein zweites Tool mit eigenem Login, eigenem Design und eigenem Abo. In Fotonizer ist die Galerie Teil des Projekts. Dein Kunde findet sie im selben Portal wie Vertrag und Rechnung.</p>
${img('/blog/app/kundenportal-mobil.jpg', 'Fotonizer Kundenportal auf dem Handy mit Begrüßung, Vertrag und Galerie')}

<h2>Was das Fotonizer-CRM kann</h2>
<ul>
  <li>Anfrageformulare zum Einbinden auf deiner Website und eine Liste aller Anfragen</li>
  <li>Pipeline mit Status für jede Anfrage</li>
  <li>Kunden und Projekte mit Tabs für Buchung, Vertrag, Galerie, Rechnung, Fragebogen, Mails und Notizen</li>
  <li>Inbox für alle Kundengespräche</li>
  <li>E-Mail-Vorlagen mit Platzhaltern, geplante Mails und Öffnungs-Tracking</li>
  <li>Buchungsseite mit Google-Kalender-Sync</li>
  <li>Auswertungen zu Umsatz, offenen Rechnungen und Konversion</li>
  <li>Push-Nachricht, sobald eine neue Anfrage kommt</li>
</ul>
${img('/blog/app/pipeline.jpg', 'Fotonizer Projekt-Pipeline von der Anfrage bis zur Bearbeitung')}

<h2>Preise</h2>
${PRICES_TABLE}
<p>Ein Vergleich mit HoneyBook, Dubsado, Studio Ninja und Co. steht unter <a href="/vergleich">fotonizer.com/vergleich</a>.</p>
${img('/blog/app/projekt.jpg', 'Fotonizer Projektansicht mit Vertrag, Galerie, Rechnung und Kundenportal')}

${cta('Dein CRM mit eingebauter Galerie', 'Anfragen, Projekte, Verträge, Rechnungen und Galerien in einem Tool. 14 Tage kostenlos.')}
`,
  },
  {
    slug: 'wetransfer-alternative-fotografen',
    title: 'WeTransfer Alternative für Fotografen: Fotos professionell an Kunden übergeben',
    excerpt: 'Ein WeTransfer-Link läuft nach ein paar Tagen ab, sieht nach nichts aus und hat keine Bildauswahl. So übergibst du Fotos so, dass deine Kunden sie gern weiterzeigen.',
    date: '2026-12-10',
    category: 'Workflow',
    readTime: 5,
    tags: [
      'WeTransfer Alternative Fotografen',
      'Fotos an Kunden übergeben',
      'Fotos an Kunden senden',
      'Bilder an Kunden schicken',
      'Online Galerie Fotograf',
    ],
    content: `
${lead('Du hast stundenlang fotografiert und tagelang bearbeitet. Und dann landet alles in einem Download-Link mit Werbung, der nach einer Woche abläuft. Das geht besser.')}

<h2>Warum WeTransfer für Fotografen nicht ideal ist</h2>
<ul>
  <li><strong>Der Link läuft ab.</strong> Wer ihn verpasst, schreibt dir Wochen später.</li>
  <li><strong>Keine Vorschau.</strong> Dein Kunde lädt ein ZIP herunter, bevor er ein einziges Foto gesehen hat.</li>
  <li><strong>Keine Bildauswahl.</strong> Favoriten für das Album sammelst du dann per Mail mit Dateinamen.</li>
  <li><strong>Kein Branding.</strong> Dein Kunde sieht Werbung statt deines Studios.</li>
  <li><strong>Gäste:</strong> Teilt das Paar den Link, sehen alle alles, auch private Bilder.</li>
</ul>
${img('/blog/app/galerie-mobil.jpg', 'Fotonizer Kundengalerien auf dem Handy in verschiedenen Stilen')}

<h2>Die Alternative: eine Online-Galerie</h2>
${img('/blog/app/kundengalerie-hero.jpg', 'Fotonizer Kundengalerie mit großem Titelbild einer Hochzeit')}
<p>Mit einer Online-Galerie sieht dein Kunde seine Fotos zuerst groß und schön und lädt sie dann herunter. In Fotonizer heißt das:</p>
<ul>
  <li>Eine Passwortseite mit deinem Titelbild als erster Eindruck</li>
  <li>Fotos ohne Beschnitt in einem von 22 Designs</li>
  <li>Favoriten, Farbmarkierungen und Kommentare für die Album-Auswahl</li>
  <li>Download einzeln oder als ZIP, und du siehst, wer was geladen hat</li>
  <li>Ein eigenes Gäste-Passwort, und private Fotos sieht nur das Paar</li>
  <li>Ablaufdatum, das du selbst bestimmst, mit Erinnerung vorher</li>
</ul>

<h2>Und wenn der Kunde trotzdem alles auf einmal will?</h2>
<p>Dafür gibt es den ZIP-Download. Bei großen Hochzeiten verschickt Fotonizer den Download in mehreren Teilen per E-Mail-Link, damit nichts abbricht.</p>
${img('/blog/app/kundengalerie.jpg', 'Fotonizer Kundengalerie mit Fotoraster und ZIP-Download aller Fotos')}
${note('Tipp: Schick die Galerie mit einer persönlichen Nachricht, nicht nur mit dem Link. Der erste Eindruck deiner Bilder ist Teil deines Service.')}

${cta('Schluss mit Download-Links', 'Übergib deine Fotos in einer Galerie, die deine Kunden gern weiterzeigen. 14 Tage kostenlos.')}
`,
  },
  {
    slug: 'online-galerie-fotografen-kundengalerie',
    title: 'Online-Galerie für Fotografen: 10 Funktionen, die deine Kundengalerie braucht',
    excerpt: 'Worauf du bei einer Kundengalerie achten solltest: Passwörter, Bildauswahl, Downloads, Wasserzeichen, Geschwindigkeit und Datenschutz. Die Checkliste für Fotografen.',
    date: '2026-12-10',
    category: 'Workflow',
    readTime: 6,
    tags: [
      'Online Galerie Fotografen',
      'Kundengalerie Fotograf',
      'Fotogalerie für Kunden',
      'Online Galerie Hochzeit',
      'Galerie Software Fotograf',
    ],
    content: `
${lead('Die Galerie ist das, was deine Kunden von deiner Arbeit am längsten in Erinnerung behalten. Hier sind die zehn Funktionen, auf die es wirklich ankommt.')}

<h2>1. Ein starker erster Eindruck</h2>
<p>Die Galerie sollte mit einem großen Titelbild öffnen, nicht mit einer Dateiliste. In Fotonizer setzt du einen Fokuspunkt, damit das Bild auf Laptop und Handy gut aussieht.</p>
${img('/blog/app/galerie-stile.jpg', 'Sechs Fotonizer Galerie-Stile: Klassisch, Mitternacht, Romantisch, Magazin, Modern, Natur')}

<h2>2. Fotos ohne Beschnitt</h2>
<p>Hochformat und Querformat sollen so erscheinen, wie du sie fotografiert hast. Ein Mosaik-Layout ohne Lücken zeigt jedes Bild in seinen echten Proportionen.</p>
${img('/blog/app/kundengalerie.jpg', 'Fotonizer Kundengalerie mit Fotoraster und ZIP-Download aller Fotos')}

<h2>3. Schnell, auch auf dem Handy</h2>
<p>Die meisten Kunden öffnen die Galerie zuerst auf dem Handy. Fotonizer liefert Galerien über ein CDN aus und skaliert Bilder passend zum Bildschirm.</p>
${img('/blog/app/galerie-mobil.jpg', 'Fotonizer Kundengalerien auf dem Handy in verschiedenen Stilen')}

<h2>4. Passwort und Gäste-Passwort</h2>
<p>Dein Kunde bekommt ein Passwort, die Gäste ein anderes. So kannst du steuern, wer was sieht.</p>
${img('/blog/app/galerie-passwort.jpg', 'Passwortgeschützte Fotonizer Galerie auf Laptop und Handy')}

<h2>5. Private Fotos</h2>
<p>Getting-Ready-Bilder oder sehr persönliche Momente markierst du als privat. Das Paar sieht sie, die Gäste nicht, auch nicht im ZIP-Download.</p>

<h2>6. Bildauswahl</h2>
<p>Favoriten, Farbmarkierungen (grün, gelb, rot) und Kommentare am Foto. Mehr dazu im Artikel zur <a href="/blog/bildauswahl-kunden-favoriten-album">Bildauswahl mit Kunden</a>.</p>
${img('/blog/app/lightbox-favoriten.jpg', 'Fotonizer Galerie-Vollbild mit Favoriten-Herz und Farbmarkierungen')}

<h2>7. Downloads unter Kontrolle</h2>
<p>Download an oder aus, einzeln oder als ZIP, und ein Protokoll, wer welches Foto geladen hat.</p>
${img('/blog/app/galerie-einstellungen.jpg', 'Fotonizer Galerie-Einstellungen mit Passwort, Gäste-Passwort, Ablaufdatum und Download-Schalter')}

<h2>8. Wasserzeichen und Ablaufdatum</h2>
<p>Für Vorschau-Galerien ein Wasserzeichen, und ein Ablaufdatum mit Erinnerung vorher.</p>

<h2>9. Sets und Videos</h2>
<p>Ordne Bilder in Sets wie „Getting Ready“, „Trauung“ und „Feier“ (26 fertige Namen zur Auswahl) und lade auch Videos hoch.</p>

<h2>10. Datenschutz</h2>
<p>Fotos von Personen sind personenbezogene Daten. Bei Fotonizer liegen sie auf Servern in der EU.</p>

${img('/blog/app/galerie-design.jpg', 'Fotonizer Galerie-Design: Stil mit einem Klick wählen, Vorschau mit echten Fotos')}

<h2>Und der Rest des Shootings?</h2>
<p>In Fotonizer ist die Galerie Teil eines Projekts mit Vertrag, Rechnung, Fragebogen und Kundenportal. Mehr dazu im Artikel <a href="/blog/software-fuer-hochzeitsfotografen-ein-tool-statt-sechs">Software für Hochzeitsfotografen</a>.</p>

${cta('Teste die Galerie mit echten Fotos', 'Lade ein Shooting hoch und schick den Link an dich selbst. 14 Tage kostenlos.')}
`,
  },
  {
    slug: 'bildauswahl-kunden-favoriten-album',
    title: 'Bildauswahl mit Kunden: So sammelst du Favoriten fürs Album ohne Mail-Chaos',
    excerpt: 'Dateinamen in E-Mails, Screenshots per WhatsApp: Die Bildauswahl kostet oft mehr Zeit als die Bearbeitung. So läuft sie mit Favoriten, Farbmarkierungen und Kommentaren.',
    date: '2026-12-10',
    category: 'Workflow',
    readTime: 5,
    tags: [
      'Bildauswahl Kunden',
      'Favoriten Galerie Fotograf',
      'Fotoauswahl Album',
      'Proofing Galerie',
      'Kunden Bilder auswählen lassen',
    ],
    content: `
${lead('„Wir hätten gern IMG_4821, IMG_4835 und das dritte von links auf Seite vier.“ Wer schon mal ein Album mit Kunden abgestimmt hat, kennt solche Mails.')}

<h2>Das Problem mit der Auswahl per Mail</h2>
<ul>
  <li>Dateinamen werden falsch abgetippt.</li>
  <li>Beide Partner schicken getrennte Listen.</li>
  <li>Du gleichst Listen ab, statt zu fotografieren oder zu bearbeiten.</li>
</ul>

<h2>Der bessere Weg: Auswahl direkt in der Galerie</h2>
${img('/blog/app/lightbox-favoriten.jpg', 'Fotonizer Galerie-Vollbild mit Favoriten-Herz und Farbmarkierungen')}
<p>In einer Fotonizer-Galerie wählt dein Kunde direkt am Bild aus:</p>
<ul>
  <li><strong>Favoriten:</strong> ein Herz für jedes Lieblingsbild</li>
  <li><strong>Farbmarkierungen:</strong> grün, gelb und rot, z. B. für „ins Album“, „vielleicht“ und „bitte nicht“</li>
  <li><strong>Kommentare:</strong> „Könnt ihr das in Schwarz-Weiß machen?“ direkt unter dem Foto</li>
</ul>
<p>Du siehst die Auswahl sofort im Dashboard und kannst die Favoriten als ZIP herunterladen.</p>

<h2>So erklärst du die Auswahl deinem Paar</h2>
<ol>
  <li>Sag klar, wie viele Bilder ins Album passen.</li>
  <li>Leg fest, was die Farben bedeuten, und schreib es in die Galerie-Nachricht.</li>
  <li>Gib eine Frist, z. B. zwei Wochen.</li>
  <li>Erinnere freundlich, wenn die Frist näher kommt.</li>
</ol>
${img('/blog/app/kundengalerie.jpg', 'Fotonizer Kundengalerie mit Fotoraster und ZIP-Download aller Fotos')}
${note('Tipp: Bitte beide Partner, gemeinsam auszuwählen. Eine gemeinsame Liste spart dir die Abstimmung zwischen zwei Listen.')}

${cta('Bildauswahl ohne Mail-Chaos', 'Favoriten, Farben und Kommentare direkt am Foto. 14 Tage kostenlos testen.')}
`,
  },
  {
    slug: 'fotografen-preise-kalkulieren',
    title: 'Preise kalkulieren als Fotograf: So berechnest du, was ein Shooting kosten muss',
    excerpt: 'Wie viel musst du für eine Hochzeit oder ein Portrait-Shooting verlangen? Eine einfache Rechnung mit Kosten, Steuern, Arbeitszeit und Zielgehalt, mit Beispiel.',
    date: '2026-12-10',
    category: 'Business Tipps',
    readTime: 7,
    tags: [
      'Fotografen Preise kalkulieren',
      'Hochzeitsfotograf Preise',
      'Preise Fotograf berechnen',
      'Stundensatz Fotograf',
      'Fotograf Preisgestaltung',
    ],
    content: `
${lead('Viele Fotografen schauen bei der Konkurrenz und setzen sich knapp darunter. Das Problem: Du weißt dann nicht, ob du davon leben kannst. Besser ist, von hinten zu rechnen.')}

${note('Die Zahlen in diesem Artikel sind ein Rechenbeispiel, keine Empfehlung. Deine Kosten, Steuern und Ziele sind anders. Für Steuerfragen frag deine Steuerberatung.')}

<h2>Schritt 1: Was willst du verdienen?</h2>
<p>Starte mit deinem Ziel: Was soll am Ende des Jahres für dich übrig bleiben? Denk daran, dass du als Selbstständiger Kranken- und Rentenversicherung, Urlaub und Krankheitstage selbst tragen musst.</p>
${img('/blog/app/analytik.jpg', 'Fotonizer Analytik mit Umsatz, Kunden und Conversion')}

<h2>Schritt 2: Was kostet dein Business?</h2>
<p>Schreib alle Jahreskosten auf:</p>
<ul>
  <li>Kamera, Objektive und Computer (Abschreibung über die Jahre)</li>
  <li>Software: Bildbearbeitung, Galerie, CRM, Buchhaltung</li>
  <li>Website, Werbung, Hochzeitsmessen</li>
  <li>Versicherungen, Steuerberatung</li>
  <li>Auto und Fahrtkosten</li>
  <li>Weiterbildung, Telefon, Büro</li>
</ul>

<h2>Schritt 3: Wie viel Zeit steckt wirklich in einem Shooting?</h2>
<p>Eine Hochzeit mit 8 Stunden Begleitung ist nicht 8 Stunden Arbeit. Dazu kommen Vorgespräch, Anfahrt, Bildauswahl, Bearbeitung, Upload, Mails und Buchhaltung. Viele Hochzeitsfotografen rechnen mit dem Drei- bis Vierfachen der Fotografierzeit.</p>

<h2>Schritt 4: Die Rechnung</h2>
<div class="comparison-table">
  <table>
    <thead><tr><th>Beispiel</th><th>Betrag</th></tr></thead>
    <tbody>
      <tr><td>Zielgewinn vor Steuern und Vorsorge</td><td>45.000 €</td></tr>
      <tr><td>Jahreskosten des Business</td><td>15.000 €</td></tr>
      <tr><td><strong>Benötigter Umsatz</strong></td><td><strong>60.000 €</strong></td></tr>
      <tr><td>Hochzeiten pro Jahr</td><td>25</td></tr>
      <tr><td><strong>Mindestpreis pro Hochzeit</strong></td><td><strong>2.400 €</strong></td></tr>
    </tbody>
  </table>
</div>
<p>Wenn du neben Hochzeiten auch Portraits oder Familien fotografierst, verteilst du den Umsatz auf alle Shootings, gewichtet nach Zeitaufwand.</p>

<h2>Schritt 5: Pakete statt Stundensätze</h2>
<p>Paare kaufen lieber ein Paket als Stunden. Biete zwei oder drei Pakete an, zum Beispiel „Standesamt“, „Halber Tag“ und „Ganzer Tag“, und Extras wie Album oder zweiter Fotograf.</p>
<p>In Fotonizer kannst du dafür interaktive Angebote verschicken: Dein Kunde klickt sein Paket und die Extras selbst an und nimmt das Angebot online an.</p>

<h2>Schritt 6: Zeit sparen erhöht deinen Stundenlohn</h2>
<p>Jede Stunde, die du bei Mails, Verträgen und Rechnungen sparst, verdienst du praktisch dazu. Genau dafür gibt es Vorlagen und Automationen.</p>
${img('/blog/app/automationen.jpg', 'Fotonizer Automationen: geplante Erinnerungs-E-Mails an Kunden')}

${cta('Angebote, die dein Kunde selbst zusammenklickt', 'Pakete, Extras und Online-Annahme in Fotonizer. 14 Tage kostenlos testen.')}
`,
  },
  {
    slug: 'anfragen-hochzeitsfotograf-beantworten-mehr-buchungen',
    title: 'Anfragen als Hochzeitsfotograf beantworten: 7 Tipps für mehr Buchungen',
    excerpt: 'Wer schnell, persönlich und klar antwortet, wird öfter gebucht. Sieben Tipps für deine Antwort auf Hochzeitsanfragen, mit Aufbau einer guten Antwort-Mail.',
    date: '2026-12-10',
    category: 'Business Tipps',
    readTime: 6,
    tags: [
      'Anfragen Hochzeitsfotograf beantworten',
      'Kunden gewinnen Fotograf',
      'mehr Buchungen Fotograf',
      'Antwort auf Anfrage Fotograf',
      'Hochzeitsfotograf Marketing',
    ],
    content: `
${lead('Brautpaare schreiben oft mehrere Fotografen gleichzeitig an. Wer zuerst persönlich antwortet, hat einen großen Vorsprung. So holst du mehr aus jeder Anfrage.')}

<h2>1. Antworte schnell</h2>
<p>Viele Paare entscheiden sich für den Fotografen, mit dem sie zuerst ein gutes Gespräch hatten. Versuch, innerhalb von 24 Stunden zu antworten. In Fotonizer bekommst du eine Push-Nachricht aufs Handy, sobald eine Anfrage reinkommt.</p>
${img('/blog/app/dashboard.jpg', 'Fotonizer Dashboard mit offenen Verträgen, Rechnungen und kommenden Shootings')}

<h2>2. Sprich das Paar mit Namen an</h2>
<p>Nenn die Namen, das Datum und den Ort. So merkt das Paar sofort, dass du die Anfrage wirklich gelesen hast.</p>

<h2>3. Bestätige die Verfügbarkeit gleich im ersten Satz</h2>
<p>„Euer Datum ist noch frei!“ ist die wichtigste Information. Stell sie an den Anfang.</p>

<h2>4. Zeig passende Bilder</h2>
<p>Statt eines Portfolio-Links zu allem: zwei, drei Galerien von ähnlichen Hochzeiten, zum Beispiel aus derselben Location.</p>
${img('/blog/app/galerie-stile.jpg', 'Sechs Fotonizer Galerie-Stile: Klassisch, Mitternacht, Romantisch, Magazin, Modern, Natur')}

<h2>5. Mach den nächsten Schritt leicht</h2>
<p>Schlag ein kurzes Kennenlerngespräch vor, per Video oder Telefon, mit einem Link zu freien Terminen. In Fotonizer hast du dafür eine eigene Buchungsseite.</p>

<h2>6. Schick die Preise, aber nicht nackt</h2>
<p>Ein Angebot mit Paketen, Bildern und einer kurzen Erklärung wirkt anders als eine Preisliste als PDF. Mit interaktiven Angeboten in Fotonizer wählt das Paar sein Paket selbst aus.</p>

<h2>7. Hak nach</h2>
<p>Viele Anfragen gehen einfach unter. Eine freundliche Nachfrage nach drei bis fünf Tagen bringt oft die Antwort. In der Pipeline siehst du, welche Anfragen noch offen sind.</p>

<h2>Aufbau einer guten Antwort-Mail</h2>
${note('Hallo Lena und Paul,<br><br>danke für eure Anfrage! Euer Datum, der 12. September, ist noch frei, und das Gut Steinhöfel ist eine wunderschöne Location.<br><br>Hier zwei Hochzeiten, die euch gefallen könnten: [Link] [Link]<br><br>Habt ihr Lust auf einen kurzen Videocall, um euch und euren Tag kennenzulernen? Hier könnt ihr direkt einen Termin wählen: [Link]<br><br>Liebe Grüße<br>Allan')}
<p>In Fotonizer speicherst du diese Mail als Vorlage mit Platzhaltern für Namen und Datum und schickst sie in Sekunden.</p>

${img('/email/booking.jpg', 'Fotonizer Buchungsseite mit Paketen und freien Terminen')}

${cta('Mehr Buchungen aus jeder Anfrage', 'Anfrageformular, Pipeline, Mail-Vorlagen und Buchungsseite in einem Tool. 14 Tage kostenlos.')}
`,
  },
]
