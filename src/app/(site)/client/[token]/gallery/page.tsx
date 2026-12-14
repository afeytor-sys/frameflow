import { createServiceClient } from '@/lib/supabase/service'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Images, Download, Heart, Share2 } from 'lucide-react'
import { getPhotoUrl } from '@/lib/utils'
import GalleryViewer from '@/components/client-portal/GalleryViewer'
import { freePhotosRemaining } from '@/lib/gallerySalesServer'
import { maskSalePhotos, SALE_PHOTO_COLUMNS, type SaleFields } from '@/lib/gallerySales'
import { getTheme } from '@/lib/galleryThemes'
import { getGalleryStoreBanner } from '@/lib/store'
import StoreBanner from '@/components/client-portal/StoreBanner'

export default async function ClientGalleryPage({ params }: { params: Promise<{ token: string }> }) {
  // Long chain of sequential, unguarded Supabase calls below — a single
  // transient failure anywhere throws and crashes the whole page with a
  // generic Next.js error screen. Catch it and show something actionable.
  try {
    return await renderClientGalleryPage(params)
  } catch (err) {
    console.error('[client/[token]/gallery] page render failed:', err)
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Images style={{ width: 28, height: 28, color: 'var(--text-muted)' }} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Galerie konnte nicht geladen werden</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: 360 }}>Bitte lade die Seite in ein paar Sekunden neu.</p>
      </div>
    )
  }
}

async function renderClientGalleryPage(params: Promise<{ token: string }>) {
  const { token } = await params
  const supabase = createServiceClient()

  // Support both custom slugs (e.g. "elisa") and raw client_token UUIDs
  let { data: project } = await supabase
    .from('projects')
    .select('id, title, photographer_id, shoot_date, location, photographer:photographers(studio_name, full_name, logo_url), client:clients(full_name)')
    .eq('custom_slug', token)
    .single()

  if (!project) {
    const { data: byToken } = await supabase
      .from('projects')
      .select('id, title, photographer_id, shoot_date, location, photographer:photographers(studio_name, full_name, logo_url), client:clients(full_name)')
      .eq('client_token', token)
      .single()
    project = byToken
  }

  if (!project) notFound()

  const photographer = (Array.isArray(project.photographer) ? project.photographer[0] : project.photographer) as { plan: string; studio_name: string | null; full_name: string; logo_url: string | null } | null
  const client = (Array.isArray(project.client) ? project.client[0] : project.client) as { full_name: string } | null

  // Fetch all galleries for this project, prefer active ones with photos
  const { data: allGalleries, error: galleryError } = await supabase
    .from('galleries')
    .select('id, title, description, status, download_enabled, watermark, design_theme, tags_enabled, cover_photo_id, expires_at')
    .eq('project_id', project.id)
    .order('created_at', { ascending: false })

  if (galleryError) {
    console.error('Gallery query error:', galleryError.message, galleryError.code)
  }

  // Pick the best gallery: first active, then any with photos, then most recent
  let gallery = null
  if (allGalleries && allGalleries.length > 0) {
    // Check each gallery for photos, starting with active ones
    const sorted = [
      ...allGalleries.filter(g => g.status === 'active'),
      ...allGalleries.filter(g => g.status !== 'active'),
    ]
    for (const g of sorted) {
      const { count } = await supabase
        .from('photos')
        .select('id', { count: 'exact', head: true })
        .eq('gallery_id', g.id)
      if ((count ?? 0) > 0) {
        gallery = g
        break
      }
    }
    // Fallback: just use the most recent gallery even if empty
    if (!gallery) gallery = allGalleries[0]
  }

  if (!gallery) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Images style={{ width: 28, height: 28, color: 'var(--text-muted)' }} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Galerie wird vorbereitet</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: 24 }}>Your photographer will upload your photos soon.</p>
        <Link href={`/client/${token}`} style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
          <ArrowLeft style={{ width: 16, height: 16 }} /> Back to portal
        </Link>
      </div>
    )
  }

  if (gallery.expires_at && new Date(gallery.expires_at) < new Date()) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Images style={{ width: 28, height: 28, color: 'var(--text-muted)' }} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Galerie abgelaufen</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: 24, maxWidth: 360 }}>Diese Galerie ist nicht mehr verfügbar. Bitte kontaktiere deinen Fotografen, wenn du weiterhin Zugriff benötigst.</p>
        <Link href={`/client/${token}`} style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
          <ArrowLeft style={{ width: 16, height: 16 }} /> Back to portal
        </Link>
      </div>
    )
  }

  // Paginate to bypass Supabase's 1000-row default limit
  type PhotoRow = { id: string; storage_url: string; thumbnail_url: string | null; filename: string; is_favorite: boolean; display_order: number; section_id: string | null; is_private?: boolean } & SaleFields
  const rawPhotos: PhotoRow[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data: page, error: pageErr } = await supabase
      .from('photos')
      .select(`id, storage_url, thumbnail_url, filename, is_favorite, display_order, section_id, is_private, ${SALE_PHOTO_COLUMNS}`)
      .eq('gallery_id', gallery.id)
      .order('display_order', { ascending: true })
      .range(from, from + PAGE - 1)
    if (pageErr) throw new Error(`[client gallery] photos query failed: ${pageErr.message}`)
    if (!page || page.length === 0) break
    rawPhotos.push(...(page as PhotoRow[]).map(p => ({ ...p, is_private: p.is_private ?? undefined })))
    if (page.length < PAGE) break
  }
  // The portal has no gallery-password gate (only the whole-portal
  // portal_password, if set), so it can't distinguish the main client from a
  // guest someone forwarded the link to — treat it like the guest/no-password
  // view of the dedicated gallery link and hide photos marked private.
  // Photos for sale that are not paid yet: watermarked copy only
  const photos = maskSalePhotos(rawPhotos.filter(p => !p.is_private))

  const { data: sections } = await supabase
    .from('gallery_sections')
    .select('id, title, display_order')
    .eq('gallery_id', gallery.id)
    .order('display_order', { ascending: true })

  const sortedPhotos = photos.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
  const gallerySections = sections || []

  // Hero image: use cover_photo_id if set, otherwise first photo
  const coverPhotoId = (gallery as { cover_photo_id?: string | null }).cover_photo_id ?? null
  const heroPhoto = coverPhotoId
    ? (sortedPhotos.find(p => p.id === coverPhotoId) ?? sortedPhotos[0] ?? null)
    : (sortedPhotos[0] ?? null)
  const heroUrl = heroPhoto?.storage_url ?? null

  const theme = getTheme((gallery as { design_theme?: string | null }).design_theme || 'classic-white')

  // Format shoot date
  const shootDate = (project as { shoot_date?: string | null }).shoot_date
  const formattedDate = shootDate
    ? new Date(shootDate).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  const heroTitle = gallery.title || project.title

  const storeBanner = await getGalleryStoreBanner(supabase, gallery.id)
  const { data: saleCfg } = await supabase
    .from('galleries').select('sale_price_cents, sale_bundle_price_cents, sale_free_count').eq('id', gallery.id).maybeSingle()
  const saleFreeRemaining = await freePhotosRemaining(supabase, gallery.id, saleCfg?.sale_free_count)
  // Own query: a missing column (migration 118 not run yet) just means the ZIP stays on.
  const { data: zipCfg } = await supabase.from('galleries').select('zip_download_enabled').eq('id', gallery.id).maybeSingle()
  const zipDownloadEnabled = zipCfg?.zip_download_enabled !== false

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, fontFamily: theme.fontFamily }}>
      {theme.fontImport && <link rel="stylesheet" href={theme.fontImport} />}

      {/* ── HERO HEADER ── */}
      <div style={{ position: 'relative' }}>
        {/* Back link — top left, over the photo */}
        <div style={{ position: 'absolute', top: 20, left: 24, zIndex: 10 }}>
          <Link
            href={`/client/${token}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'rgba(255,255,255,0.85)',
              fontSize: '0.8125rem',
              fontWeight: 500,
              textDecoration: 'none',
              background: 'rgba(0,0,0,0.28)',
              backdropFilter: 'blur(8px)',
              padding: '6px 14px',
              borderRadius: '999px',
              border: '1px solid rgba(255,255,255,0.15)',
            }}
          >
            <ArrowLeft style={{ width: 14, height: 14 }} />
            Back to portal
          </Link>
        </div>

        {/* Hero photo — full width, no overlay, no gradient */}
        {heroUrl && (
          <div style={{
            width: '100%',
            height: 'clamp(480px, 65vw, 720px)',
            overflow: 'hidden',
            background: '#1A1A18',
          }}>
            <img
              src={getPhotoUrl(heroUrl, 1920, 80, 'cover')}
              alt=""
              fetchPriority="high"
              decoding="async"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center 30%',
                display: 'block',
              }}
            />
          </div>
        )}

        {/* Text block — below the photo, themed background */}
        <div style={{
          background: theme.bg,
          padding: '28px clamp(20px, 5vw, 64px) 20px',
          textAlign: 'center',
          borderBottom: `1px solid ${theme.border}`,
        }}>
          <h1 style={{
            color: theme.text,
            fontFamily: theme.fontFamily,
            fontSize: 'clamp(1.5rem, 3.5vw, 2.25rem)',
            fontWeight: theme.headerStyle === 'bold' ? 700 : 400,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            margin: 0,
          }}>
            {heroTitle}
          </h1>
          {formattedDate && (
            <p style={{
              color: theme.textMuted,
              fontSize: '0.75rem',
              fontWeight: 400,
              letterSpacing: '0.06em',
              marginTop: 6,
              textTransform: 'uppercase',
            }}>
              {formattedDate}
            </p>
          )}
        </div>
      </div>

      {storeBanner && <StoreBanner banner={storeBanner} />}

      {/* ── GALLERY CONTENT ── */}
      <div style={{ padding: '32px 0 64px' }}>
        {sortedPhotos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '96px 0' }}>
            <Images style={{ width: 40, height: 40, color: theme.textMuted, margin: '0 auto 16px', opacity: 0.4 }} />
            <p style={{ color: theme.textMuted, fontSize: '0.875rem' }}>Noch keine Fotos in dieser Galerie.</p>
          </div>
        ) : (
          <GalleryViewer
            galleryId={gallery.id}
            projectId={project.id}
            galleryTitle={gallery.title || project.title || 'Galerie'}
            clientName={client?.full_name || ''}
            initialPhotos={sortedPhotos}
            initialSections={gallerySections}
            downloadEnabled={gallery.download_enabled}
            zipDownloadEnabled={zipDownloadEnabled}
            commentsEnabled={true}
            showWatermark={false}
            token={token}
            theme={theme}
            photoCount={sortedPhotos.length}
            sale={saleCfg ? { pricePerPhotoCents: saleCfg.sale_price_cents, bundlePriceCents: saleCfg.sale_bundle_price_cents, freeTotal: saleCfg.sale_free_count ?? 0, freeRemaining: saleFreeRemaining } : null}
            tagsEnabled={Array.isArray((gallery as { tags_enabled?: string[] | null }).tags_enabled) ? ((gallery as { tags_enabled?: string[] | null }).tags_enabled?.length ?? 0) > 0 : true}
          />
        )}
      </div>
    </div>
  )
}
