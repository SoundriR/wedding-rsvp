-- Individual RSVP identities, while retaining group-linked legacy tokens.
alter table public.guests
  add column if not exists organization_group text,
  add column if not exists dietary_restrictions text,
  add column if not exists is_active boolean not null default true;

alter table public.rsvp_access_tokens
  add column if not exists guest_id uuid references public.guests(guest_id) on delete cascade;
alter table public.rsvp_access_tokens
  add column if not exists token_ciphertext text,
  add column if not exists token_iv text,
  add column if not exists token_tag text;
create unique index if not exists rsvp_access_tokens_one_active_guest_idx
  on public.rsvp_access_tokens(guest_id)
  where guest_id is not null and revoked_at is null;

create or replace function public.issue_guest_rsvp_token(p_guest_id uuid, p_expires_at timestamptz default null)
returns text language plpgsql security definer set search_path = '' as $$
declare v_token text; v_group uuid;
begin
  if not public.is_wedding_admin() then raise exception 'Administrator access required'; end if;
  select "groupId" into v_group from public.guests where guest_id=p_guest_id and is_active;
  if v_group is null then raise exception 'Active guest not found'; end if;
  update public.rsvp_access_tokens set revoked_at=now()
    where guest_id=p_guest_id and revoked_at is null;
  -- Retire a legacy shared group bearer token as soon as the group starts
  -- moving to per-person links; it could otherwise still edit this guest.
  update public.rsvp_access_tokens set revoked_at=now()
    where group_id=v_group and guest_id is null and revoked_at is null;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.rsvp_access_tokens(token_hash, group_id, guest_id, expires_at)
    values (extensions.digest(convert_to(v_token,'UTF8'),'sha256'), v_group, p_guest_id, p_expires_at);
  return v_token;
end; $$;
revoke all on function public.issue_guest_rsvp_token(uuid,timestamptz) from public, anon;
grant execute on function public.issue_guest_rsvp_token(uuid,timestamptz) to authenticated;

create or replace function public.get_rsvp_guest(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'guest', to_jsonb(gu) - 'groupId' - 'relationshipType',
    'events', coalesce((select jsonb_agg(to_jsonb(e) || jsonb_build_object('rsvp',er.rsvp) order by e."order",e.event_id)
      from public.event_responses er join public.event e on e.event_id=er."eventId"
      where er."guestId"=gu.guest_id), '[]'::jsonb),
    'dietaryRestrictions', coalesce(gu.dietary_restrictions,'')
  )
  from public.rsvp_access_tokens t join public.guests gu on gu.guest_id=t.guest_id
  join public."group" g on g.group_id=gu."groupId"
  where t.token_hash=extensions.digest(convert_to(p_token,'UTF8'),'sha256')
    and t.guest_id is not null and t.revoked_at is null
    and (t.expires_at is null or t.expires_at>now()) and gu.is_active;
$$;

create or replace function public.submit_guest_rsvp(p_token text,p_payload jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_guest_id uuid; v_group_id uuid; v_response jsonb; v_event uuid;
begin
  select gu.guest_id,gu."groupId" into v_guest_id,v_group_id
  from public.rsvp_access_tokens t join public.guests gu on gu.guest_id=t.guest_id
  where t.token_hash=extensions.digest(convert_to(p_token,'UTF8'),'sha256')
    and t.guest_id is not null and t.revoked_at is null
    and (t.expires_at is null or t.expires_at>now()) and gu.is_active;
  if v_guest_id is null then return false; end if;
  if jsonb_typeof(p_payload)<>'object' or jsonb_typeof(p_payload->'event_responses')<>'array' then
    raise exception 'Invalid RSVP payload';
  end if;
  update public.guests set dietary_restrictions=coalesce(p_payload->>'dietaryRestrictions',dietary_restrictions)
    where guest_id=v_guest_id;
  for v_response in select value from jsonb_array_elements(p_payload->'event_responses') loop
    v_event := (v_response->>'eventId')::uuid;
    if v_response->>'rsvp' not in ('No Response','Accepted','Declined') then raise exception 'Invalid RSVP response'; end if;
    update public.event_responses set rsvp=v_response->>'rsvp'
      where "guestId"=v_guest_id and "eventId"=v_event;
    if not found then raise exception 'Event response does not exist'; end if;
  end loop;
  return true;
end; $$;

revoke all on function public.get_rsvp_guest(text) from public, anon, authenticated;
revoke all on function public.submit_guest_rsvp(text,jsonb) from public, anon, authenticated;
grant execute on function public.get_rsvp_guest(text) to service_role;
grant execute on function public.submit_guest_rsvp(text,jsonb) to service_role;

create or replace function public.list_guest_rsvp_statuses()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_wedding_admin() then raise exception 'Administrator access required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'guest_id',gu.guest_id,'firstName',gu."firstName",'lastName',gu."lastName",
    'organization_group',gu.organization_group,'is_active',gu.is_active,
    'dietaryRestrictions',gu.dietary_restrictions,'responses',coalesce((
      select jsonb_agg(jsonb_build_object('eventId',e.event_id,'event',e.title,'rsvp',er.rsvp)
        order by e."order",e.event_id)
      from public.event_responses er join public.event e on e.event_id=er."eventId"
      where er."guestId"=gu.guest_id),'[]'::jsonb),
    'token_status',case when not gu.is_active then 'inactive' else coalesce((
      select case when t.revoked_at is not null then 'revoked'
        when t.expires_at is not null and t.expires_at<=now() then 'expired' else 'active' end
      from public.rsvp_access_tokens t where t.guest_id=gu.guest_id order by t.created_at desc limit 1
    ),'missing') end
  ) order by gu."lastName",gu."firstName") from public.guests gu join public."group" g on g.group_id=gu."groupId"),'[]'::jsonb);
end; $$;
revoke all on function public.list_guest_rsvp_statuses() from public, anon;
grant execute on function public.list_guest_rsvp_statuses() to authenticated;

create or replace function public.admin_import_guests(p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_row jsonb; v_first text; v_last text; v_group text; v_guest uuid; v_created integer:=0; v_existing integer:=0; v_ids jsonb:='[]'::jsonb;
begin
  if not public.is_wedding_admin() then raise exception 'Administrator access required'; end if;
  if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)>1000 then raise exception 'Invalid import'; end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_first:=trim(v_row->>'firstName'); v_last:=trim(v_row->>'lastName'); v_group:=nullif(trim(v_row->>'group'), '');
    if length(v_first) not between 1 and 100 or length(v_last) not between 1 and 100 then raise exception 'First and last name are required'; end if;
    select gu.guest_id into v_guest from public.guests gu
      where lower(trim(gu."firstName"))=lower(v_first) and lower(trim(gu."lastName"))=lower(v_last)
        and coalesce(lower(gu.organization_group),'')=coalesce(lower(v_group),'') limit 1;
    if v_guest is not null then v_existing:=v_existing+1; v_guest:=null; continue; end if;
    insert into public."group" default values returning group_id into v_guest;
    insert into public.guests("groupId","firstName","lastName","relationshipType",organization_group)
      values(v_guest,v_first,v_last,'Primary',v_group) returning guest_id into v_guest;
    insert into public.event_responses("eventId","guestId",rsvp)
      select event_id,v_guest,'No Response' from public.event where auto_invite
      on conflict ("guestId","eventId") do nothing;
    v_created:=v_created+1;
    v_ids:=v_ids||jsonb_build_array(jsonb_build_object('guest_id',v_guest,'firstName',v_first,'lastName',v_last));
  end loop;
  return jsonb_build_object('created',v_created,'duplicates',v_existing,'guests',v_ids);
end; $$;
revoke all on function public.admin_import_guests(jsonb) from public, anon;
grant execute on function public.admin_import_guests(jsonb) to authenticated;

create or replace function public.admin_deactivate_guest(p_guest_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_wedding_admin() then raise exception 'Administrator access required'; end if;
  update public.guests set is_active=false where guest_id=p_guest_id;
  if not found then return false; end if;
  update public.rsvp_access_tokens set revoked_at=now() where guest_id=p_guest_id and revoked_at is null;
  update public.rsvp_access_tokens set revoked_at=now()
    where group_id=(select "groupId" from public.guests where guest_id=p_guest_id)
      and guest_id is null and revoked_at is null;
  return true;
end; $$;
revoke all on function public.admin_deactivate_guest(uuid) from public, anon;
grant execute on function public.admin_deactivate_guest(uuid) to authenticated;

create or replace function public.admin_update_guest(p_guest_id uuid,p_first_name text,p_last_name text,p_group text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_wedding_admin() then raise exception 'Administrator access required'; end if;
  if length(trim(p_first_name)) not between 1 and 100 or length(trim(p_last_name)) not between 1 and 100 or length(coalesce(p_group,''))>200 then
    raise exception 'Invalid guest details';
  end if;
  update public.guests set "firstName"=trim(p_first_name),"lastName"=trim(p_last_name),organization_group=nullif(trim(p_group),'')
    where guest_id=p_guest_id;
  return found;
end; $$;
revoke all on function public.admin_update_guest(uuid,text,text,text) from public, anon;
grant execute on function public.admin_update_guest(uuid,text,text,text) to authenticated;
