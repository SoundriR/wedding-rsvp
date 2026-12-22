-- Some hosted projects omit default grants on new public tables.
-- Only the server reads the archive and stores ciphertext after rotation.
grant select (guest_id, token_hash, token_ciphertext, token_iv, token_tag,
              expires_at, revoked_at, created_at)
  on public.rsvp_access_tokens to service_role;
grant update (token_ciphertext, token_iv, token_tag)
  on public.rsvp_access_tokens to service_role;
notify pgrst, 'reload schema';
