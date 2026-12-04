insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('gallery', 'gallery', true, 10485760, array['image/jpeg','image/png','image/webp']),
  ('guest_gallery', 'guest_gallery', true, 104857600,
    array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read is needed by the existing public image URLs. Only administrators
-- may mutate objects in this initial secure baseline.
create policy wedding_gallery_public_read on storage.objects for select to anon, authenticated
  using (bucket_id in ('gallery', 'guest_gallery'));
create policy wedding_gallery_admin_upload on storage.objects for insert to authenticated
  with check (bucket_id in ('gallery', 'guest_gallery') and public.is_wedding_admin());
create policy wedding_gallery_admin_update on storage.objects for update to authenticated
  using (bucket_id in ('gallery', 'guest_gallery') and public.is_wedding_admin())
  with check (bucket_id in ('gallery', 'guest_gallery') and public.is_wedding_admin());
create policy wedding_gallery_admin_delete on storage.objects for delete to authenticated
  using (bucket_id in ('gallery', 'guest_gallery') and public.is_wedding_admin());

