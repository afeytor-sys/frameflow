-- Photographers could not see single-photo download activity for galleries
-- without a project: the read policy joined through projects. Galleries carry
-- photographer_id themselves, so check that instead.
drop policy if exists "Gallery owner can read photo downloads" on gallery_photo_downloads;

create policy "Gallery owner can read photo downloads"
  on gallery_photo_downloads for select
  using (
    exists (
      select 1 from galleries g
      where g.id = gallery_photo_downloads.gallery_id
        and g.photographer_id = auth.uid()
    )
  );
