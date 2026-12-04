-- Admin identity is asserted only through trusted Supabase app_metadata.
create or replace function public.is_wedding_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$ select coalesce(auth.jwt()->'app_metadata'->>'role' = 'admin', false); $$;

-- Admin-only token issuance. The raw value is returned once; only its digest is stored.
create or replace function public.issue_rsvp_token(p_group_id uuid, p_expires_at timestamptz default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not public.is_wedding_admin() then raise exception 'Administrator access required'; end if;
  if not exists (select 1 from public."group" where group_id = p_group_id) then
    raise exception 'Group not found';
  end if;
  update public.rsvp_access_tokens set revoked_at = now()
  where group_id = p_group_id and revoked_at is null;
  insert into public.rsvp_access_tokens(token_hash, group_id, expires_at)
  values (extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), p_group_id, p_expires_at);
  return v_token;
end;
$$;
revoke all on function public.issue_rsvp_token(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.issue_rsvp_token(uuid, timestamptz) to authenticated;

alter table public."group" enable row level security;
alter table public.guests enable row level security;
alter table public.event enable row level security;
alter table public.event_responses enable row level security;
alter table public.faq enable row level security;
alter table public.gallery enable row level security;
alter table public.guestbook enable row level security;
alter table public.guest_uploaded_images enable row level security;
alter table public.guest_image_comments enable row level security;
alter table public.rsvp_access_tokens enable row level security;

-- No direct anonymous access to guest lists, RSVP data, or token hashes.
create policy group_admin_all on public."group" for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy guests_admin_all on public.guests for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy event_public_read on public.event for select to anon, authenticated using (true);
create policy event_admin_write on public.event for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy event_responses_admin_all on public.event_responses for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy faq_public_read on public.faq for select to anon, authenticated using (true);
create policy faq_admin_write on public.faq for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy gallery_visible_read on public.gallery for select to anon
  using ("isVisible" = true);
create policy gallery_authenticated_read on public.gallery for select to authenticated
  using ("isVisible" = true or public.is_wedding_admin());
create policy gallery_admin_write on public.gallery for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());

-- Guestbook submission is intended to move behind a rate-limited server action.
-- There are no anonymous INSERT/UPDATE/DELETE policies in this baseline.
create policy guestbook_public_visible_read on public.guestbook for select to anon
  using ("isVisible" = true);
create policy guestbook_authenticated_read on public.guestbook for select to authenticated
  using ("isVisible" = true or public.is_wedding_admin());
create policy guestbook_admin_write on public.guestbook for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());

-- Guest photo gallery public writes are disabled until uploads and comments are
-- moved to a validated server endpoint with size/type limits and spam controls.
create policy guest_uploaded_images_public_read on public.guest_uploaded_images
  for select to anon, authenticated using (true);
create policy guest_uploaded_images_admin_write on public.guest_uploaded_images for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy guest_image_comments_public_read on public.guest_image_comments
  for select to anon, authenticated using (true);
create policy guest_image_comments_admin_write on public.guest_image_comments for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());
create policy rsvp_tokens_admin_all on public.rsvp_access_tokens for all to authenticated
  using (public.is_wedding_admin()) with check (public.is_wedding_admin());

-- Authenticated non-admins receive no broad table access. The two RSVP RPCs
-- are the only public entry points for guest-specific RSVP data.
revoke all on public."group", public.guests, public.event, public.event_responses,
  public.faq, public.gallery, public.guestbook, public.guest_uploaded_images,
  public.guest_image_comments, public.rsvp_access_tokens from anon, authenticated;
grant select on public.event, public.faq to anon, authenticated;
grant select on public.gallery, public.guestbook to anon, authenticated;
grant select on public.guest_uploaded_images, public.guest_image_comments to anon, authenticated;
grant all on public."group", public.guests, public.event, public.event_responses,
  public.faq, public.gallery, public.guestbook, public.guest_uploaded_images,
  public.guest_image_comments, public.rsvp_access_tokens to authenticated;
grant usage, select on all sequences in schema public to authenticated;

