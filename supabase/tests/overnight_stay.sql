begin;
set local request.jwt.claims='{"app_metadata":{"role":"admin"}}';
do $$
declare
  suffix text := gen_random_uuid()::text;
  ids uuid[] := '{}';
  links text[] := '{}';
  item jsonb;
  profile jsonb;
  person uuid;
  edit jsonb;
  bearer text;
begin
  for i in 1..4 loop
    bearer := encode(extensions.gen_random_bytes(32),'hex');
    item := jsonb_build_object(
      'firstName','Test'||i,'lastName',suffix,'greeting','Ciao Test'||i,
      'group',case when i<=2 then suffix when i=3 then 'Other'||suffix else '' end,
      'delegate',i=2,'hash',encode(extensions.digest(bearer,'sha256'),'hex'),
      'iv','fixture','tag','fixture','ciphertext','fixture');
    if i<4 then item := item || jsonb_build_object('overnight_stay',i in (1,3)); end if;
    perform public.manage_wedding(jsonb_build_array(item));
    select guest_id into strict person from public.guests where "firstName"='Test'||i and "lastName"=suffix;
    ids := array_append(ids,person);
    links := array_append(links,bearer);
    if i=1 then edit := (item - 'overnight_stay') || jsonb_build_object('guestId',person); end if;
  end loop;
  for i in 1..4 loop
    profile := public.get_rsvp_guest(links[i]);
    assert (profile->>'overnight_stay')::boolean = (i in (1,3));
    assert jsonb_array_length(profile->'people') = case when i=2 then 2 else 1 end;
    assert not exists(select from jsonb_array_elements(profile->'people') p where p ? 'overnight_stay');
  end loop;
  assert (select count(*) from jsonb_array_elements(public.list_guest_rsvp_statuses()) g
    where g->>'lastName'=suffix and (g->>'overnight_stay')::boolean)=2;
  for i in 0..1 loop
    perform public.submit_guest_rsvp(links[2], jsonb_build_array(jsonb_build_object(
      'id',ids[1],'status',case when i=0 then 'Accepted' else 'Declined' end,'revision',i)));
    assert (public.get_rsvp_guest(links[1])->>'overnight_stay')::boolean;
  end loop;
  perform public.manage_wedding(jsonb_build_array(edit));
  assert (public.get_rsvp_guest(links[1])->>'overnight_stay')::boolean;
  perform public.manage_wedding(jsonb_build_array(edit || '{"overnight_stay":false}'));
  assert not (public.get_rsvp_guest(links[1])->>'overnight_stay')::boolean;
  assert public.get_rsvp_guest(links[1])#>>'{people,0,status}'='Declined';
  update public.rsvp_access_tokens set revoked_at=now() where guest_id=ids[3];
  assert public.get_rsvp_guest(links[3]) is null;
  assert public.get_rsvp_guest('invalid') is null;
  assert not has_function_privilege('anon','public.manage_wedding(jsonb)','execute');
  perform set_config('test.wedding_edit',edit::text,true);
end $$;
set local role authenticated;
set local request.jwt.claims='{"app_metadata":{"role":"guest"}}';
do $$
declare edit jsonb := current_setting('test.wedding_edit')::jsonb;
begin
  update public.guests set overnight_stay=true where guest_id=(edit->>'guestId')::uuid;
  assert not found;
  begin
    perform public.manage_wedding(jsonb_build_array(edit || '{"overnight_stay":true}'));
    assert false;
  exception when raise_exception then assert sqlerrm='Forbidden'; end;
end $$;
rollback;
