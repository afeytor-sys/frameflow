import type { Metadata } from 'next'
import { Toaster } from 'react-hot-toast'
import CookieBanner from '@/components/CookieBanner'
import GoogleAnalytics from '@/components/GoogleAnalytics'
import MetaPixel from '@/components/MetaPixel'
import ThemeProvider from '@/components/ThemeProvider'
import { dmSans, jetbrainsMono, siteMetadata } from '../rootShared'
import '../globals.css'

export const metadata: Metadata = siteMetadata

/**
 * Root layout for the public client gallery (/gallery/[token]).
 *
 * It is separate from the site layout on purpose: the site layout reads the
 * visitor's language cookie, which makes every page under it render fresh on
 * each visit. The gallery is German-only and reads no cookies, so with its
 * own layout Vercel can cache it (see `revalidate` in the page) and serve it
 * instantly. Settings saves still refresh it through revalidatePath.
 */
export default function GalleryRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning className={`${dmSans.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased">
        <ThemeProvider>
          <div style={{ position: 'relative', zIndex: 1 }}>
            {children}
            <CookieBanner />
            <GoogleAnalytics />
            <MetaPixel />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  borderRadius: '12px',
                  fontSize: '13.5px',
                  fontFamily: 'DM Sans, system-ui, sans-serif',
                  fontWeight: '500',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--card-shadow-hover)',
                  padding: '10px 14px',
                },
                success: { iconTheme: { primary: '#2A9B68', secondary: 'white' } },
                error: { iconTheme: { primary: '#C43B2C', secondary: 'white' } },
              }}
            />
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
