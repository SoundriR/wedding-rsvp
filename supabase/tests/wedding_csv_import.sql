begin;
set local request.jwt.claims='{"app_metadata":{"role":"admin"}}';

do $$
declare
  first_token text := encode(extensions.gen_random_bytes(32), 'hex');
  second_token text := encode(extensions.gen_random_bytes(32), 'hex');
  fixture text := 'CSV SQL ' || gen_random_uuid();
  first_row jsonb := jsonb_build_object(
    'firstName', fixture, 'greeting', 'Ciao, "amica"!', 'group', fixture, 'delegate', true,
    'overnight_stay', false, 'hash', encode(extensions.digest(first_token, 'sha256'), 'hex'),
    'iv', 'fixture', 'tag', 'fixture', 'ciphertext', 'fixture');
  second_row jsonb := first_row || jsonb_build_object(
    'greeting', 'À bientôt, con l’affetto di sempre!', 'delegate', false, 'overnight_stay', true,
    'hash', encode(extensions.digest(second_token, 'sha256'), 'hex'));
  batch jsonb := jsonb_build_array(first_row, second_row);
  first_invite jsonb;
  second_invite jsonb;
begin
  begin
    perform public.import_wedding_guests(jsonb_build_array(first_row, second_row || '{"greeting":""}'));
    assert false, 'Invalid import accepted';
  exception when raise_exception then
    assert sqlerrm = 'Invalid row';
  end;
  assert not exists (select from public.guests where "firstName" = fixture);
  assert public.get_rsvp_guest(first_token) is null;

  assert public.import_wedding_guests(batch) = 'imported';
  assert public.import_wedding_guests(jsonb_build_array(
    first_row || '{"hash":"replay","ciphertext":"replaced"}', second_row)) = 'already_imported';
  assert (select count(*) = 2 from public.guests where "firstName" = fixture and "lastName" is null);

  first_invite := public.get_rsvp_guest(first_token);
  second_invite := public.get_rsvp_guest(second_token);
  assert first_invite->>'greeting' = first_row->>'greeting';
  assert second_invite->>'greeting' = second_row->>'greeting';
  assert first_invite#>>'{people,0,id}' <> second_invite#>>'{people,0,id}';
  assert first_invite#>>'{people,1,id}' = second_invite#>>'{people,0,id}';
  assert second_invite#>>'{people,0,name}' = fixture;
  assert second_invite#>>'{people,0,status}' = 'No Response';
  assert second_invite->>'overnight_stay' = 'true' and first_invite->>'overnight_stay' = 'false';
  assert jsonb_array_length(first_invite->'people') = 2;
  assert jsonb_array_length(second_invite->'people') = 1;
  assert first_invite#>'{people,1,note}' = 'null'::jsonb;

  perform set_config('request.jwt.claims', '{"app_metadata":{"role":"guest"}}', true);
  begin
    perform public.import_wedding_guests(batch);
    assert false, 'Non-admin import accepted';
  exception when raise_exception then
    assert sqlerrm = 'Forbidden';
  end;
end $$;
rollback;
