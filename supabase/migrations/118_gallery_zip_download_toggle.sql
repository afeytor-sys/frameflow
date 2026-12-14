-- Lets the photographer turn off the "Alle Fotos herunterladen" (ZIP) button
-- while single-photo downloads stay on.
ALTER TABLE galleries ADD COLUMN IF NOT EXISTS zip_download_enabled boolean NOT NULL DEFAULT true;
