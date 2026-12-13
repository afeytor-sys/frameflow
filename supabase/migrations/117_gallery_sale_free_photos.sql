-- Photos included for free in a sale gallery ("10 Fotos inklusive").
-- The client picks them in the cart; they are unlocked at once.

ALTER TABLE galleries
  ADD COLUMN IF NOT EXISTS sale_free_count integer NOT NULL DEFAULT 0
    CHECK (sale_free_count >= 0 AND sale_free_count <= 1000);

-- Which photos of an order were taken from the free quota. They count
-- against the quota for good, also when the rest of the order is cancelled.
ALTER TABLE gallery_orders
  ADD COLUMN IF NOT EXISTS free_photo_ids uuid[] NOT NULL DEFAULT '{}';
