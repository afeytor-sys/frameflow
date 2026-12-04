# Fotonizer: verified features (checked in code on 2026-12-04)

Only claim what is in this list. Re-check the path before using a feature in new copy.

| Feature | Where in the code |
|---|---|
| Dashboard with overview, projects, clients, pipeline (lead stages) | `src/app/(site)/(dashboard)/dashboard/{page,projects,clients,pipeline}` |
| Inbox: all client conversations in one place | `dashboard/inbox` |
| Lead / contact forms (embeddable, public `/form/[formId]`) and inquiries list ("Anfragen") | `dashboard/forms`, `dashboard/anfragen`, `src/app/(site)/form` |
| Questionnaires sent to clients (`/q/[token]`) | `dashboard/questionnaires` |
| Booking types with recurring availability and specific slots; public booking page `/b/[photographerSlug]` | `dashboard/booking-types`, `src/app/(site)/b` |
| Google Calendar sync | `src/app/api/integrations/google/*` |
| Contracts with templates, online e-signature, PDF download | `dashboard/contracts`, `api/contracts/sign`, `ContractPDFDownload.tsx` |
| Online offers (`/a/[slug]`) that clients accept online; service and content presets | `dashboard/offers`, `api/offers/[id]/accept` |
| Interactive quotes with fixed / single-choice / multiple-choice sections (client picks packages) | `dashboard/quotes`, `api/quotes/submit` |
| Invoices with automatic numbering, sent by email; Kleinunternehmer §19 UStG supported | `dashboard/invoices`, `api/invoices/*` |
| Email templates with placeholders, scheduled emails, email open tracking | `dashboard/email-vorlagen`, `api/emails/schedule`, `src/app/(site)/track/open` |
| Automations: shoot reminders (7 days / 2 days before), scheduled emails, gallery expiry warnings | `dashboard/automations`, `api/cron/*` |
| Client portal per project (`/client/[token]`): gallery, contract, invoice, questionnaire, timeline, moodboard | `src/app/(site)/client/[token]/*`, `api/moodboard` |
| Online galleries: password screen with cover photo, guest password, download on/off, watermark, expiry date, colour tags (green/yellow/red) for selection, favourites, photo comments, ZIP download, per-photo download log, video upload (MP4/MOV), HEIC support, sections/sets, 26 preset set names, cover focus point, gallery styles, CDN-cached (opens in ~0.1–0.2 s) | `src/app/(gallery)/gallery/[token]`, `components/dashboard/GalleryTab.tsx`, `api/galleries/*`, `api/photos/*` |
| Client portal sections (toggle per project): contract, gallery, timeline, Treffpunkt with "Route in Google Maps", weather for the shoot day, moodboard, questionnaire, invoice | `components/dashboard/PortalSettingsTab.tsx`, `src/app/(site)/client/[token]/page.tsx` |
| Projects with tabs: overview, booking, contract, gallery, invoice, questionnaire, emails, notes, portal | `components/dashboard/ProjectTabs.tsx` |
| 22 gallery designs: 15 colour themes (Classic White … Nordic) + 7 layout presets (Editorial Serif, Modern Minimal, Timeless Luxury, Fashion Magazine, Documentary, Soft Romantic, Bold Contemporary) | `src/lib/galleryThemes.ts` |
| Store: products linked to a gallery, variants, extras, coupon codes, orders paid by bank transfer with a payment reference (`/s/[photographerSlug]/[productSlug]`) | `dashboard/store`, `src/lib/store.ts` |
| Analytics: revenue, open invoices, conversion | `dashboard/analytics` |
| Push notifications (web push) and in-app notifications | `api/push`, `src/lib/webpush.ts` |
| Made in Germany (Allan, Berlin), servers in the EU, fast (confirmed by Allan 2026-12-04; Vercel functions in Dublin `dub1`) | `vercel.json` |
| Light and dark mode; German and English | `ThemeProvider.tsx`, `messages/de.json`, `messages/en.json` |
| Plans (`src/components/marketing/PricingSection.tsx`): Starter €17 / 20 GB, Pro €35 / 1 TB, Studio €49 / 2 TB (new prices from Dec 2026; Stripe prices must match); annual 10 % off (Starter €184, Pro €378, Studio €529 per year); 14-day free trial | |

## Do NOT claim (not found in code, or unverified)

- Online card payments for clients (Stripe is only used for the Fotonizer subscription; store orders are paid by bank transfer).
- Team / multi-user accounts: the Studio plan advertises "bis zu 3 Fotografen-Accounts", but no team feature was found in the code. Ask Allan before using it.
- "200+ Fotografen", star ratings and the named testimonials on the landing page: unconfirmed.
- Native mobile apps, XRechnung/ZUGFeRD, DATEV export, Zapier, print lab fulfilment.
