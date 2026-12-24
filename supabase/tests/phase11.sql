begin;
set local request.jwt.claims='{"app_metadata":{"role":"admin"}}';
do $$
declare
  family text := gen_random_uuid()::text;
  tokens text[] := '{}';
  ids uuid[] := '{}';
  batch jsonb := '[]';
  answer jsonb;
begin
  for i in 1..4 loop
    tokens[i] := encode(extensions.gen_random_bytes(32),'hex');
    batch := batch || jsonb_build_object('firstName','Demo '||i,'greeting','Ciao, demo!',
      'group',family,'delegate',true,'overnight_stay',true,
      'hash',encode(extensions.digest(tokens[i],'sha256'),'hex'),
      'iv','fixture','tag','fixture','ciphertext','fixture');
  end loop;
  assert import_wedding_guests(batch)='imported';
  assert import_wedding_guests(batch)='already_imported';
  for i in 1..4 loop
    assert jsonb_array_length(get_rsvp_guest(tokens[i])->'people')=4;
    ids[i] := (get_rsvp_guest(tokens[i])#>>'{people,0,id}')::uuid;
    if i>2 then
      perform manage_wedding(jsonb_build_array(batch->(i-1)||jsonb_build_object('guestId',ids[i],'delegate',false)));
      assert jsonb_array_length(get_rsvp_guest(tokens[i])->'people')=1;
    end if;
  end loop;
  assert not has_function_privilege('anon','public.reset_wedding_rsvp(uuid,integer)','execute');
  for i in 1..2 loop
    answer := jsonb_build_object('id',ids[i+2],'revision',0,'status',case when i=1 then 'Accepted' else 'Declined' end);
    if i=1 then answer := answer || '{"note":"delegated"}'; end if;
    perform submit_guest_rsvp(tokens[i],jsonb_build_array(answer));
    begin
      perform submit_guest_rsvp(tokens[3-i],jsonb_build_array(answer));
      assert false;
    exception when raise_exception then assert sqlerrm='Conflict'; end;
    perform set_config('request.jwt.claims','{}',true);
    begin
      perform reset_wedding_rsvp(ids[i+2],1);
      assert false;
    exception when insufficient_privilege then null; end;
    perform set_config('request.jwt.claims','{"app_metadata":{"role":"admin"}}',true);
    assert reset_wedding_rsvp(ids[i+2],1);
    assert not reset_wedding_rsvp(ids[i+2],1);
    assert get_rsvp_guest(tokens[i+2])#>>'{people,0,status}'='No Response';
    assert (select delegated_note is null from event_responses where "guestId"=ids[i+2] and "eventId"=wedding_id());
    answer := jsonb_build_object('id',ids[i+2],'revision',2,'status',case when i=1 then 'Declined' else 'Accepted' end);
    if i=2 then answer := answer || '{"note":"private"}'; end if;
    perform submit_guest_rsvp(tokens[i+2],jsonb_build_array(answer));
    assert get_rsvp_guest(tokens[i+2])#>>'{people,0,status}'=answer->>'status';
  end loop;
  assert get_rsvp_guest(tokens[1])::text not like '%private%';
  assert reset_wedding_rsvp(ids[4],3);
  assert get_rsvp_guest(tokens[4])#>>'{people,0,note}' is null;
  assert get_rsvp_guest(tokens[3])#>>'{people,0,status}'='Declined';
end $$;
rollback;
