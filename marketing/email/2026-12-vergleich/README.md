# Kampagne 2026-12 „Mehr als ein WeTransfer-Link“

**Ziel:** Testanmeldungen (14 Tage) von selbstständigen Fotografen im DACH-Raum.
**Link-Ziel 2:** https://fotonizer.com/vergleich

## Betreff (A/B)
1. Deine Fotos verdienen mehr als WeTransfer
2. Ein Tool statt zwei (CRM + Galerie)
3. Schluss mit 5 Tools für dein Fotobusiness
4. Allan hier: Ich hab das für uns gebaut

**Preheader:** CRM, Verträge, Rechnungen und wunderschöne Kundengalerien in einem Tool. Made in Germany, Server in der EU.

## Bilder
Liegen in `public/email/` (werden nach dem Deploy unter https://fotonizer.com/email/… ausgeliefert):
`hero.jpg` (Galerie Laptop + Handy), `grid.jpg` (Mosaik), `phones.jpg` (Portal, Galerie, Vertrag), `booking.jpg` (Buchungsseite), `dashboard-gallery.jpg` (Admin, aktuell ungenutzt).
Alle echt, aus dem Demo-Account (Galerie „Hochzeit Lena & Paul“ mit 15 Fotos aus Allans Portfolio-Startseite, Studio „Hermann Hochzeitsfotografie“).

## Vor dem Versand
1. Page `/vergleich` und `public/email/` deployen (erst nach Allans OK).
2. In `email.html` die Bildpfade ersetzen:
   `sed -i '' 's#../../../public/#https://fotonizer.com/#g' email.html`
3. `{{Vorname|du}}` und `{{UNSUBSCRIBE_URL}}` an die Tags des Mail-Tools anpassen (Brevo: `{{ contact.FIRSTNAME }}`, `{{ unsubscribe }}`).
4. Nur an Kontakte mit Einwilligung senden (UWG §7). Kalte Massenmails an Fotografen sind in Deutschland abmahnfähig.
5. Testmail an Gmail, Outlook und Apple Mail, auf Handy und Desktop prüfen.
6. Vergleichsangaben auf `/vergleich` sind Stand 4.12.2026; vor dem Versand kurz gegenprüfen.
