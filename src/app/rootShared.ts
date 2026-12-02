import type { Metadata } from 'next'
import { DM_Sans, JetBrains_Mono } from 'next/font/google'

// Shared by the two root layouts: the site ((site)/layout.tsx) and the
// public client gallery ((gallery)/layout.tsx).

export const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-body',
  display: 'swap',
})

export const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
})

export const siteMetadata: Metadata = {
  title: {
    default: 'Fotonizer — Photographer Studio Management Software',
    template: '%s | Fotonizer',
  },
  description:
    'The all-in-one photographer studio management software. Send photos to clients, manage contracts, client galleries and bookings. The Pixieset alternative built for Europe.',
  keywords: [
    'photographer studio management software',
    'client gallery software photographers',
    'photography contract software',
    'pixieset alternative',
    'honeybook for photographers europe',
    'send photos to clients photographer',
    'photography studio management',
    'client portal photographer',
    'photography booking software',
    'digital contracts photographers',
  ],
  authors: [{ name: 'Fotonizer' }],
  creator: 'Fotonizer',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    alternateLocale: 'de_DE',
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: 'Fotonizer',
    title: 'Fotonizer — Photographer Studio Management Software',
    description:
      'The all-in-one photographer studio management software. Send photos to clients, manage contracts, client galleries and bookings. The Pixieset alternative built for Europe.',
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_APP_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'Fotonizer — Photographer Studio Management Software for client galleries, contracts and bookings',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fotonizer — Photographer Studio Management Software',
    description:
      'The all-in-one photographer studio management software. Send photos to clients, manage contracts, client galleries and bookings. The Pixieset alternative built for Europe.',
    images: [`${process.env.NEXT_PUBLIC_APP_URL}/og-image.png`],
  },
  robots: { index: true, follow: true },
  other: {
    'facebook-domain-verification': 'g6zbn83lry5yot67hexyna1rz296mg',
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Frameflow',
  },
}
