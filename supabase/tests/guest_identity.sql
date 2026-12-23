begin;
set local request.jwt.claims='{"app_metadata":{"role":"admin"}}';

do $$
declare
  person uuid;
  first_name text := 'Demo97 ' || gen_random_uuid();
  bearer text := encode(extensions.gen_random_bytes(32),'hex');
  greeting text := 'Carissimi amici di una vita, siamo felici di avervi con noi! À bientôt, con l’affetto di sempre.';
  row_data jsonb := jsonb_build_object(
    'firstName',first_name,'lastName','Demo','greeting','  '||greeting||'  ',
    'group','','delegate',false,'overnight_stay',true,
    'hash',encode(extensions.digest(bearer,'sha256'),'hex'),
    'iv','fixture','tag','fixture','ciphertext','fixture');
  edit jsonb;
  invalid jsonb;
  profile jsonb;
begin
  foreach invalid in array array['{"firstName":""}'::jsonb,'{"greeting":" \t \u00a0 "}','{"greeting":null}'] loop
    begin
      perform public.manage_wedding(jsonb_build_array(row_data || invalid));
      assert false, 'Invalid entry accepted';
    exception when raise_exception then assert sqlerrm='Invalid row';
    end;
  end loop;

  perform public.manage_wedding(jsonb_build_array(row_data));
  select guest_id into strict person from public.guests where "firstName"=first_name;
  assert public.get_rsvp_guest(bearer)->>'greeting'=greeting;

  edit := jsonb_build_object('guestId',person,'lastName','   ','greeting','Ciao!');
  perform public.manage_wedding(jsonb_build_array(row_data || edit));
  assert (select "lastName" is null from public.guests where guest_id=person);
  profile := public.get_rsvp_guest(bearer);
  assert profile->>'greeting'='Ciao!';
  assert profile#>>'{people,0,name}'=first_name;
  assert profile#>>'{people,0,id}'=person::text;
  assert jsonb_array_length(profile->'people')=1;
  assert (profile->>'overnight_stay')::boolean;

  begin
    perform public.manage_wedding(jsonb_build_array(row_data || '{"lastName":null,"greeting":"Ciao!"}'));
    assert false, 'An ambiguous duplicate was accepted';
  exception when raise_exception then assert sqlerrm='Duplicate';
  end;
  assert (select count(*)=1 from public.guests where "firstName"=first_name);

  update public.guests set greeting=null where guest_id=person;
  assert public.get_rsvp_guest(bearer)->'greeting'='null'::jsonb;
end $$;
rollback;
