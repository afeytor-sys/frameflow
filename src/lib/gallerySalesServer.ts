// Server-only helpers for selling photos in a gallery.
import type { createServiceClient } from '@/lib/supabase/service'

type Admin = ReturnType<typeof createServiceClient>

/** How many included photos were already picked in this gallery. */
export async function freePhotosUsed(admin: Admin, galleryId: string): Promise<number> {
  const { data } = await admin.from('gallery_orders').select('free_photo_ids').eq('gallery_id', galleryId)
  return (data ?? []).reduce((n, o) => n + ((o.free_photo_ids as string[] | null)?.length ?? 0), 0)
}

/** How many of the gallery's included photos the client can still pick. */
export async function freePhotosRemaining(admin: Admin, galleryId: string, freeCount: number | null | undefined): Promise<number> {
  const total = freeCount ?? 0
  if (total <= 0) return 0
  return Math.max(0, total - await freePhotosUsed(admin, galleryId))
}
