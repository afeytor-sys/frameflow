-- Migration 116: sell extra photos inside a gallery
--
-- Photographers mark photos as "zum Kauf". Clients see a watermarked copy
-- (watermarked_url) until the photographer marks the order as paid, which
-- sets sale_unlocked and releases the original (storage_url).

ALTER TABLE photos ADD COLUMN IF NOT EXISTS for_sale boolean NOT NULL DEFAULT false;
ALTER TABLE photos ADD COLUMN IF NOT EXISTS sale_unlocked boolean NOT NULL DEFAULT false;
ALTER TABLE photos ADD COLUMN IF NOT EXISTS watermarked_url text;

ALTER TABLE galleries ADD COLUMN IF NOT EXISTS sale_price_cents integer;
ALTER TABLE galleries ADD COLUMN IF NOT EXISTS sale_bundle_price_cents integer;

-- Watermark: a PNG (logo, or text rendered in the browser) plus placement
ALTER TABLE photographers ADD COLUMN IF NOT EXISTS watermark_url text;
ALTER TABLE photographers ADD COLUMN IF NOT EXISTS watermark_position text NOT NULL DEFAULT 'center';
ALTER TABLE photographers ADD COLUMN IF NOT EXISTS watermark_opacity integer NOT NULL DEFAULT 40;
ALTER TABLE photographers ADD COLUMN IF NOT EXISTS watermark_scale integer NOT NULL DEFAULT 40;

CREATE TABLE IF NOT EXISTS gallery_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photographer_id uuid NOT NULL REFERENCES photographers(id) ON DELETE CASCADE,
  gallery_id uuid NOT NULL REFERENCES galleries(id) ON DELETE CASCADE,
  photo_ids uuid[] NOT NULL,
  is_bundle boolean NOT NULL DEFAULT false,
  client_name text NOT NULL,
  client_email text NOT NULL,
  total_cents integer NOT NULL,
  payment_reference text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX IF NOT EXISTS gallery_orders_gallery_idx ON gallery_orders (gallery_id, created_at DESC);

ALTER TABLE gallery_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gallery_orders_select_own ON gallery_orders;
CREATE POLICY gallery_orders_select_own ON gallery_orders FOR SELECT
  USING (photographer_id = auth.uid());
DROP POLICY IF EXISTS gallery_orders_update_own ON gallery_orders;
CREATE POLICY gallery_orders_update_own ON gallery_orders FOR UPDATE
  USING (photographer_id = auth.uid()) WITH CHECK (photographer_id = auth.uid());
-- Orders are created by the server (service role) only.

-- ── Tighten anonymous access to photos ────────────────────────────────────
-- Gallery visitors read and update photos with the anon key (favorites, tags,
-- private marks). Until now that covered every column, so anyone could read
-- the original URL of any photo, or change it. Visitors now get only the
-- columns the gallery viewer needs; the pages themselves load photos on the
-- server with the service role. Signed-in photographers keep their own
-- policies (photos_*_own).
DROP POLICY IF EXISTS photos_select_public ON photos;
CREATE POLICY photos_select_public ON photos FOR SELECT TO anon USING (true);
DROP POLICY IF EXISTS photos_update_public ON photos;
CREATE POLICY photos_update_public ON photos FOR UPDATE TO anon USING (true) WITH CHECK (true);

REVOKE SELECT, INSERT, UPDATE, DELETE ON photos FROM anon;
GRANT SELECT (id, gallery_id, filename, is_favorite, tag, is_private, display_order, section_id, media_type, width, height, for_sale, sale_unlocked) ON photos TO anon;
GRANT UPDATE (is_favorite, tag, is_private) ON photos TO anon;
