import type { BlogPost } from './blog'
import { cta, img, lead, note, LEGAL_NOTE } from './blog-de-shared'

// German template posts (December 2026). Legal and tax content is general
// information with a disclaimer (LEGAL_NOTE); keep it that way.

export const vorlagenPosts: BlogPost[] = [
  {
    slug: 'fotografen-vertrag-vorlage-hochzeit',
    title: 'Fotografen-Vertrag: Vorlage und Checkliste für Hochzeitsfotografen',
    excerpt: 'Was gehört in einen Vertrag für Hochzeitsfotografen? Die 12 wichtigsten Punkte als Checkliste, von Honorar und Anzahlung bis Nutzungsrechte, Ausfall und Datenschutz.',
    date: '2026-12-10',
    category: 'Vorlagen',
    readTime: 8,
    tags: [
      'Fotografen Vertrag Vorlage',
      'Hochzeitsfotograf Vertrag Muster',
      'Vertrag Hochzeitsfotografie',
      'Fotovertrag Vorlage',
      'Vertrag online unterschreiben Fotograf',
    ],
    content: `
${lead('Ein guter Vertrag schützt dich und dein Paar. Er klärt, was du lieferst, was es kostet und was passiert, wenn etwas schiefgeht. Hier ist die Checkliste, nach der viele Hochzeitsfotografen ihre Verträge aufbauen.')}

${LEGAL_NOTE}

<h2>Die 12 Punkte, die in deinen Vertrag gehören</h2>

<h3>1. Vertragsparteien</h3>
<p>Dein vollständiger Name oder Studioname mit Anschrift und die Namen und Adressen beider Partner.</p>
${img('/blog/app/kundenportal-mobil.jpg', 'Fotonizer Kundenportal auf dem Handy mit Begrüßung, Vertrag und Galerie')}

<h3>2. Leistung</h3>
<p>Datum, Ort(e), Beginn und Dauer der Begleitung, z. B. „8 Stunden ab Getting Ready“. Dazu, was enthalten ist: Paarshooting, Gruppenfotos, zweiter Fotograf, Videos.</p>

<h3>3. Honorar und Anzahlung</h3>
<p>Gesamtpreis, Höhe der Anzahlung und wann sie fällig ist. Viele Fotografen verlangen eine Anzahlung zur Reservierung des Termins und den Rest kurz vor oder nach der Hochzeit.</p>

<h3>4. Fahrt- und Nebenkosten</h3>
<p>Kilometerpauschale, Übernachtung bei weiten Anreisen, Verpflegung am Hochzeitstag.</p>

<h3>5. Lieferumfang und Lieferzeit</h3>
<p>Ungefähre Anzahl bearbeiteter Bilder, Art der Bearbeitung, Lieferweg (z. B. Online-Galerie) und Lieferzeit in Wochen. Wie lange bleibt die Galerie online?</p>

<h3>6. Bildauswahl und Bearbeitung</h3>
<p>Die Auswahl der Bilder und der Bearbeitungsstil liegen bei dir. Zusätzliche Retuschen kannst du gegen Aufpreis anbieten.</p>

<h3>7. Nutzungsrechte</h3>
<p>Dein Paar bekommt in der Regel ein einfaches Nutzungsrecht für private Zwecke. Das Urheberrecht selbst bleibt bei dir (§ 29 UrhG). Regle auch, ob du Bilder für dein Portfolio, deine Website oder Instagram nutzen darfst. Das ist eine eigene Einwilligung, siehe unseren Artikel zum <a href="/blog/model-release-vorlage-nutzungsrechte-fotografen">Model Release</a>.</p>

<h3>8. Ausfall des Fotografen</h3>
<p>Was passiert, wenn du krank wirst? Üblich ist die Zusage, einen gleichwertigen Ersatzfotografen zu suchen, und sonst die Rückzahlung bereits gezahlter Beträge.</p>

<h3>9. Stornierung durch das Paar</h3>
<p>Eine gestaffelte Regel, je nachdem wie lange vor der Hochzeit abgesagt wird. Achte darauf, dass die Beträge angemessen sind.</p>

<h3>10. Widerrufsrecht</h3>
<p>Schließt du den Vertrag online oder per E-Mail mit Verbrauchern, kann ein 14-tägiges Widerrufsrecht bestehen. Eine korrekte Widerrufsbelehrung gehört dann in den Vertrag. Lass diesen Teil unbedingt prüfen.</p>

<h3>11. Haftung und Datensicherung</h3>
<p>Begrenzung der Haftung auf Vorsatz und grobe Fahrlässigkeit (soweit zulässig), Hinweis auf Backups mit zwei Kameras oder Speicherkarten und wie lange du die Daten archivierst.</p>

<h3>12. Datenschutz</h3>
<p>Wie du personenbezogene Daten des Paares und der Gäste verarbeitest und speicherst (DSGVO). Ein Hinweis auf deine Datenschutzerklärung reicht oft als Verweis.</p>

<h2>Unterschrift: online statt ausdrucken</h2>
${img('/blog/app/vertraege.jpg', 'Fotonizer Vertragsübersicht mit gesendeten und unterschriebenen Verträgen')}
<p>Ein PDF zum Ausdrucken, Unterschreiben und Einscannen kostet dein Paar Zeit und dich Nerven. In Fotonizer legst du deine Vertragsvorlage einmal an und nutzt sie für jede Hochzeit wieder. Dein Paar unterschreibt online im Kundenportal, und beide bekommen ein PDF.</p>
<ul>
  <li>Eigene Vertragsvorlagen, einmal anlegen und wiederverwenden</li>
  <li>Online-Unterschrift auf Handy oder Laptop</li>
  <li>PDF-Download für beide Seiten</li>
  <li>Du siehst im Projekt sofort, ob unterschrieben wurde</li>
</ul>

${cta('Verträge, die dein Paar in 2 Minuten unterschreibt', 'Vorlage anlegen, Link schicken, fertig. 14 Tage kostenlos testen.')}
`,
  },
  {
    slug: 'model-release-vorlage-nutzungsrechte-fotografen',
    title: 'Model Release Vorlage: Einwilligung und Nutzungsrechte für Fotografen',
    excerpt: 'Wann brauchst du ein Model Release, was muss drinstehen und wie regelst du Nutzungsrechte? Mit Checkliste für Portfolio, Instagram, Werbung und Shootings mit Kindern.',
    date: '2026-12-10',
    category: 'Vorlagen',
    readTime: 7,
    tags: [
      'Model Release Vorlage',
      'Model Release Muster',
      'Nutzungsrechte Fotos Vertrag',
      'Einwilligung Fotos veröffentlichen',
      'Recht am eigenen Bild Fotograf',
      'TfP Vertrag',
    ],
    content: `
${lead('Du hast ein tolles Shooting gemacht und willst die Bilder auf Instagram und deiner Website zeigen. Dafür brauchst du in den meisten Fällen die Einwilligung der abgebildeten Personen. Das Model Release regelt genau das.')}

${LEGAL_NOTE}

<h2>Warum du eine Einwilligung brauchst</h2>
<p>In Deutschland dürfen Bildnisse von Personen grundsätzlich nur mit ihrer Einwilligung verbreitet oder öffentlich gezeigt werden (§ 22 Kunsturhebergesetz, KUG). Ausnahmen gibt es zum Beispiel für Personen als Beiwerk neben einer Landschaft oder für Versammlungen (§ 23 KUG). Für dein Portfolio mit Paaren, Familien oder Models greifen diese Ausnahmen meist nicht. Dazu kommt die DSGVO, denn Fotos von Personen sind personenbezogene Daten.</p>

<h2>Model Release und Nutzungsrechte: zwei verschiedene Dinge</h2>
<ul>
  <li><strong>Model Release:</strong> Die abgebildete Person erlaubt <em>dir</em>, ihr Bild für bestimmte Zwecke zu zeigen.</li>
  <li><strong>Nutzungsrechte:</strong> Du als Urheber erlaubst <em>deinem Kunden</em>, deine Fotos zu nutzen (§ 31 UrhG). Meist ist das ein einfaches Nutzungsrecht für private Zwecke. Das Urheberrecht selbst bleibt immer bei dir.</li>
</ul>

<h2>Checkliste: Das gehört in dein Model Release</h2>
<ol>
  <li><strong>Parteien:</strong> Fotograf und abgebildete Person(en) mit Namen und Anschrift</li>
  <li><strong>Shooting:</strong> Datum, Ort, Art des Shootings</li>
  <li><strong>Zwecke:</strong> einzeln ankreuzbar, z. B. Website, Instagram und Facebook, Print-Werbung, Wettbewerbe, Ausstellungen</li>
  <li><strong>Dauer und Gebiet:</strong> z. B. zeitlich und räumlich unbeschränkt oder begrenzt</li>
  <li><strong>Bearbeitung:</strong> Retusche und Bildbearbeitung im üblichen Rahmen</li>
  <li><strong>Namensnennung:</strong> ob der Name genannt werden darf</li>
  <li><strong>Vergütung:</strong> Honorar oder TfP (Time for Prints)</li>
  <li><strong>Widerruf:</strong> Eine datenschutzrechtliche Einwilligung kann für die Zukunft widerrufen werden (Art. 7 Abs. 3 DSGVO). Kläre, was dann mit bereits veröffentlichten Bildern passiert.</li>
  <li><strong>Datenschutzhinweis:</strong> wie du die Daten speicherst</li>
  <li><strong>Unterschrift</strong> mit Datum</li>
</ol>

<h2>Shootings mit Kindern</h2>
<p>Bei Minderjährigen willigen die Sorgeberechtigten ein, in der Regel beide Elternteile. Je nach Alter sollte auch das Kind selbst einverstanden sein. Bei Familienshootings fragen viele Fotografen besonders zurückhaltend nach der Veröffentlichung.</p>
${img('/blog/app/galerie-passwort.jpg', 'Passwortgeschützte Fotonizer Galerie auf Laptop und Handy')}

<h2>Hochzeitsgäste</h2>
<p>Für Gruppen- und Gästefotos in deinem Portfolio ist die Lage schwieriger. Viele Fotografen zeigen öffentlich nur das Brautpaar und lassen Gäste weg oder fragen gezielt nach.</p>

<h2>So machst du es in Fotonizer</h2>
${img('/blog/app/vertraege.jpg', 'Fotonizer Vertragsübersicht mit gesendeten und unterschriebenen Verträgen')}
<p>Du kannst deine Einwilligung als Vertragsvorlage in Fotonizer anlegen, mit ankreuzbaren Zwecken im Text. Dein Kunde unterschreibt online im Kundenportal, und beide bekommen ein PDF. So liegt die Einwilligung direkt beim Projekt und du findest sie in Sekunden wieder.</p>

${cta('Einwilligungen online unterschreiben lassen', 'Vorlage einmal anlegen, bei jedem Shooting wiederverwenden. 14 Tage kostenlos.')}
`,
  },
  {
    slug: 'rechnung-fotograf-kleinunternehmer-muster',
    title: 'Rechnung als Fotograf: Pflichtangaben, Kleinunternehmer-Hinweis und Muster',
    excerpt: 'Was muss auf die Rechnung eines Fotografen? Pflichtangaben, der richtige Hinweis nach § 19 UStG für Kleinunternehmer, die Grenzen seit 2025 und die E-Rechnung.',
    date: '2026-12-10',
    category: 'Vorlagen',
    readTime: 7,
    tags: [
      'Rechnung Fotograf',
      'Rechnung Fotograf Kleinunternehmer',
      'Rechnung Muster Fotograf',
      '§19 UStG Rechnung',
      'Kleinunternehmerregelung Fotograf',
      'Pflichtangaben Rechnung',
    ],
    content: `
${lead('Die Rechnung ist das letzte Dokument, das dein Kunde von dir bekommt. Sie sollte korrekt sein und genauso professionell aussehen wie deine Fotos. Hier ist, was drauf muss.')}

${LEGAL_NOTE}

<h2>Pflichtangaben auf einer normalen Rechnung</h2>
<p>Wenn du Umsatzsteuer ausweist, gelten die Angaben aus § 14 Abs. 4 UStG:</p>
${img('/blog/app/dashboard.jpg', 'Fotonizer Dashboard mit offenen Verträgen, Rechnungen und kommenden Shootings')}
<ol>
  <li>Dein Name und deine Anschrift</li>
  <li>Name und Anschrift deines Kunden</li>
  <li>Deine Steuernummer oder Umsatzsteuer-ID</li>
  <li>Ausstellungsdatum</li>
  <li>Fortlaufende Rechnungsnummer</li>
  <li>Art und Umfang der Leistung, z. B. „Hochzeitsreportage, 8 Stunden, inkl. Online-Galerie“</li>
  <li>Datum oder Zeitraum der Leistung</li>
  <li>Nettobetrag, Steuersatz und Steuerbetrag</li>
  <li>Bruttobetrag</li>
</ol>
<p>Für Rechnungen bis 250 € brutto gelten vereinfachte Regeln (Kleinbetragsrechnung).</p>

<h2>Rechnung als Kleinunternehmer</h2>
<p>Viele Fotografen nutzen die Kleinunternehmerregelung nach § 19 UStG. Seit 2025 gilt: Dein Umsatz darf im Vorjahr höchstens <strong>25.000 €</strong> betragen haben und im laufenden Jahr <strong>100.000 €</strong> nicht überschreiten. Dann weist du keine Umsatzsteuer aus.</p>
<p>Wichtig ist der Hinweis auf der Rechnung, zum Beispiel:</p>
${note('„Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.“')}
<p>Seit 2025 dürfen Kleinunternehmer vereinfachte Rechnungen ausstellen. Eine fortlaufende Rechnungsnummer und deine Steuernummer schaden trotzdem nie und machen deine Buchhaltung einfacher.</p>

<h2>E-Rechnung: was gilt für Fotografen?</h2>
<p>Seit 2025 müssen Unternehmen E-Rechnungen <em>empfangen</em> können, also zum Beispiel eine XRechnung von einem Geschäftskunden. Kleinunternehmer müssen selbst keine E-Rechnungen ausstellen. Für Rechnungen an Privatkunden, also an Brautpaare und Familien, reicht weiterhin ein PDF.</p>

<h2>Muster: so kann deine Rechnung aussehen</h2>
<div class="comparison-table">
  <table>
    <tbody>
      <tr><td><strong>Rechnung Nr.</strong></td><td>2026-042</td></tr>
      <tr><td><strong>Datum</strong></td><td>10.12.2026</td></tr>
      <tr><td><strong>Leistung</strong></td><td>Hochzeitsreportage am 12.09.2026, 8 Stunden, inkl. Online-Galerie</td></tr>
      <tr><td><strong>Betrag</strong></td><td>2.400,00 €</td></tr>
      <tr><td><strong>Abzüglich Anzahlung</strong></td><td>– 600,00 €</td></tr>
      <tr><td><strong>Zu zahlen</strong></td><td>1.800,00 € bis 24.12.2026</td></tr>
      <tr><td colspan="2"><em>Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</em></td></tr>
    </tbody>
  </table>
</div>

<h2>Rechnungen in Fotonizer</h2>
${img('/blog/app/rechnungen.jpg', 'Fotonizer Rechnungsübersicht mit bezahlten, offenen und überfälligen Rechnungen')}
<ul>
  <li>Automatische, fortlaufende Rechnungsnummer</li>
  <li>Kleinunternehmer-Hinweis nach § 19 UStG, einmal in den Einstellungen festgelegt</li>
  <li>Rechnung per E-Mail verschicken und im Kundenportal anzeigen</li>
  <li>Offene Beträge und Umsatz in der Auswertung</li>
</ul>

${cta('Rechnungen in einer Minute', 'Mit Kleinunternehmer-Hinweis, automatischer Nummer und Versand per Mail. 14 Tage kostenlos.')}
`,
  },
  {
    slug: 'fragebogen-hochzeitsfotograf-vorlage',
    title: 'Fragebogen für Hochzeitsfotografen: 25 Fragen vor der Hochzeit (Vorlage)',
    excerpt: 'Die wichtigsten Fragen, die du deinem Brautpaar vor der Hochzeit stellen solltest: Ablauf, Personen, Gruppenfotos, Wünsche und No-Gos. Als Vorlage zum Übernehmen.',
    date: '2026-12-10',
    category: 'Vorlagen',
    readTime: 6,
    tags: [
      'Fragebogen Hochzeitsfotograf',
      'Fragebogen Hochzeit Fotograf Vorlage',
      'Shooting Fragebogen',
      'Vorgespräch Hochzeitsfotograf',
      'Hochzeit Ablaufplan Fotograf',
    ],
    content: `
${lead('Je besser du den Tag kennst, desto entspannter fotografierst du. Ein guter Fragebogen erspart dir Stress am Hochzeitstag und zeigt deinem Paar, dass du an alles denkst.')}

<h2>Ablauf und Orte</h2>
<ol>
  <li>Wo findet das Getting Ready statt, und wann sollen wir anfangen?</li>
  <li>Adresse und Uhrzeit der standesamtlichen oder freien Trauung?</li>
  <li>Adresse der Location für die Feier?</li>
  <li>Gibt es einen Zeitplan oder einen Hochzeitsplaner (Name, Telefon)?</li>
  <li>Wann ist das Paarshooting geplant, und habt ihr einen Lieblingsort?</li>
  <li>Gibt es Programmpunkte wie Reden, Spiele, Eröffnungstanz, Torte oder Feuerwerk? Wann?</li>
  <li>Dürfen wir in der Kirche oder im Standesamt mit oder ohne Blitz fotografieren? Gibt es Regeln?</li>
</ol>
${img('/blog/app/kundenportal-mobil.jpg', 'Fotonizer Kundenportal auf dem Handy mit Begrüßung, Vertrag und Galerie')}

<h2>Personen</h2>
<ol start="8">
  <li>Wer sind eure Trauzeugen?</li>
  <li>Welche Familienmitglieder sind euch besonders wichtig?</li>
  <li>Gibt es schwierige Familienkonstellationen, die wir kennen sollten?</li>
  <li>Wer kann uns bei den Gruppenfotos helfen und die Leute zusammenrufen?</li>
  <li>Kommen Kinder, die besonders fotografiert werden sollen?</li>
</ol>

<h2>Gruppenfotos</h2>
<ol start="13">
  <li>Welche Gruppenfotos wünscht ihr euch? (z. B. Familie Braut, Familie Bräutigam, Freunde, alle Gäste)</li>
  <li>Soll es ein großes Gruppenfoto mit allen Gästen geben?</li>
</ol>

<h2>Wünsche und Stil</h2>
<ol start="15">
  <li>Welche drei Momente dürfen auf keinen Fall fehlen?</li>
  <li>Gibt es Details, die euch wichtig sind (Ringe, Kleid, Deko, Papeterie)?</li>
  <li>Habt ihr Inspirationen oder ein Moodboard?</li>
  <li>Gibt es Dinge, die ihr nicht fotografiert haben möchtet?</li>
  <li>Gibt es Überraschungen, von denen der Partner nichts wissen darf?</li>
</ol>

<h2>Organisation</h2>
<ol start="20">
  <li>Gibt es für uns einen Platz beim Essen und eine Mahlzeit?</li>
  <li>Wo können wir parken?</li>
  <li>Wie ist die Schlechtwetter-Alternative?</li>
  <li>Wer ist am Tag euer Ansprechpartner für uns?</li>
  <li>Dürfen wir ausgewählte Bilder in unserem Portfolio und auf Instagram zeigen?</li>
  <li>Gibt es noch etwas, das wir wissen sollten?</li>
</ol>

<h2>Den Fragebogen online verschicken</h2>
${img('/blog/app/fragebogen.jpg', 'Fotonizer Fragebögen mit Vorlagen für Hochzeit, Portrait und Event')}
<p>In Fotonizer legst du diese Fragen einmal als Fragebogen-Vorlage an. Dein Paar füllt ihn online im Kundenportal aus, direkt neben Vertrag, Timeline und Treffpunkt. Die Antworten landen automatisch im Projekt, und du hast am Hochzeitstag alles auf dem Handy.</p>
${note('Tipp: Schick den Fragebogen etwa 4 bis 6 Wochen vor der Hochzeit. Dann stehen die meisten Details fest, und es bleibt Zeit für Rückfragen.')}

${cta('Fragebogen, Timeline und Vertrag in einem Portal', 'Dein Paar findet alles unter einem Link. 14 Tage kostenlos testen.')}
`,
  },
]
