/**
 * Shared "delete a gallery for real" logic: cleans up every photo's
 * storage file (R2 + legacy Supabase Storage) before deleting the
 * gallery row (which cascade-deletes its `photos` rows in the DB).
 *
 * Used by both the authenticated delete route
 * (src/app/api/galleries/[galleryId]/delete/route.ts) and the
 * expired-galleries cron, which runs with a service-role client and no
 * user session to check ownership against.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { deletePhotoStorageFiles } from '@/lib/photoStorage'

const PAGE = 1000

async function fetchAllStorageUrls(supabase: SupabaseClient, galleryId: string): Promise<string[]> {
  const urls: string[] = []
  let from = 0
  while (true) {
    const { data, error } = await supabase
      .from('photos')
      .select('storage_url, watermarked_url')
      .eq('gallery_id', galleryId)
      .range(from, from + PAGE - 1)

    if (error) throw error
    if (!data || data.length === 0) break
    for (const p of data as { storage_url: string | null; watermarked_url?: string | null }[]) {
      if (p.storage_url) urls.push(p.storage_url)
      if (p.watermarked_url) urls.push(p.watermarked_url)
    }
    if (data.length < PAGE) break
    from += PAGE
  }
  return urls
}

export async function deleteGalleryWithStorage(galleryId: string, supabase: SupabaseClient): Promise<void> {
  // Collect the file URLs first: once the gallery row is gone its photos
  // rows are cascade-deleted too.
  let urls: string[] = []
  try {
    urls = await fetchAllStorageUrls(supabase, galleryId)
  } catch (err) {
    console.warn('[deleteGalleryWithStorage] Could not list storage files:', err)
  }

  // Delete the row before the files and make sure it is really gone. A
  // delete that RLS filters out returns no error and 0 rows; trusting it
  // reported success, wiped the files, and left a broken gallery behind.
  const { data: deleted, error: dbError } = await supabase
    .from('galleries')
    .delete()
    .eq('id', galleryId)
    .select('id')
  if (dbError) throw dbError
  if (!deleted || deleted.length === 0) throw new Error('Gallery was not deleted')

  try {
    await deletePhotoStorageFiles(urls, supabase)
  } catch (err) {
    // An orphaned file is better than failing a delete that already happened.
    console.warn('[deleteGalleryWithStorage] Storage cleanup failed:', err)
  }
}
