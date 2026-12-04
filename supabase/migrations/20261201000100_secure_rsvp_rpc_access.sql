-- Public RSVP RPCs are callable only from the trusted Next.js server.
-- Rate limiting is kept in Postgres so requests cannot bypass it by calling
-- PostgREST directly with the public anon key.

create table public.rsvp_rate_limits (
  key_hash bytea primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

create index rsvp_rate_limits_window_idx on public.rsvp_rate_limits(window_started_at);
alter table public.rsvp_rate_limits enable row level security;
revoke all on public.rsvp_rate_limits from public, anon, authenticated;
grant all on public.rsvp_rate_limits to service_role;

create or replace function public.consume_rsvp_rate_limit(
  p_token text,
  p_ip text,
  p_action text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
  v_window interval := interval '1 minute';
  v_token_count integer;
  v_ip_count integer;
  v_now timestamptz := now();
begin
  if p_action = 'read' then
    v_limit := 30;
  elsif p_action = 'submit' then
    v_limit := 5;
  else
    return false;
  end if;

  if p_token is null or length(p_token) <> 64 or p_ip is null or length(p_ip) > 128 then
    return false;
  end if;

  delete from public.rsvp_rate_limits
    where window_started_at < v_now - interval '1 day';

  insert into public.rsvp_rate_limits(key_hash, window_started_at, request_count)
  values (
    extensions.digest(convert_to(p_action || ':token:' || p_token, 'UTF8'), 'sha256'),
    v_now,
    1
  )
  on conflict (key_hash) do update set
    window_started_at = case
      when public.rsvp_rate_limits.window_started_at <= v_now - v_window then v_now
      else public.rsvp_rate_limits.window_started_at
    end,
    request_count = case
      when public.rsvp_rate_limits.window_started_at <= v_now - v_window then 1
      else least(public.rsvp_rate_limits.request_count + 1, v_limit + 1)
    end
  returning request_count into v_token_count;

  insert into public.rsvp_rate_limits(key_hash, window_started_at, request_count)
  values (
    extensions.digest(convert_to(p_action || ':ip:' || p_ip, 'UTF8'), 'sha256'),
    v_now,
    1
  )
  on conflict (key_hash) do update set
    window_started_at = case
      when public.rsvp_rate_limits.window_started_at <= v_now - v_window then v_now
      else public.rsvp_rate_limits.window_started_at
    end,
    request_count = case
      when public.rsvp_rate_limits.window_started_at <= v_now - v_window then 1
      else least(public.rsvp_rate_limits.request_count + 1, v_limit + 1)
    end
  returning request_count into v_ip_count;

  return v_token_count <= v_limit and v_ip_count <= v_limit;
end;
$$;

revoke all on function public.consume_rsvp_rate_limit(text, text, text) from public, anon, authenticated;
grant execute on function public.consume_rsvp_rate_limit(text, text, text) to service_role;

revoke all on function public.get_rsvp_group(text) from public, anon, authenticated;
revoke all on function public.submit_group_rsvp(text, jsonb) from public, anon, authenticated;
grant execute on function public.get_rsvp_group(text) to service_role;
grant execute on function public.submit_group_rsvp(text, jsonb) to service_role;

-- RSVP-only clients omit personal/contact fields. Preserve their existing
-- values when those keys are not part of the submitted payload.
create or replace function public.submit_group_rsvp(p_token text, p_payload jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_guest jsonb;
  v_response jsonb;
  v_guest_id uuid;
  v_event_id uuid;
begin
  select t.group_id into v_group_id
  from public.rsvp_access_tokens t
  where t.token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
    and t.revoked_at is null
    and (t.expires_at is null or t.expires_at > now());
  if v_group_id is null then return false; end if;
  if jsonb_typeof(p_payload) <> 'object' or jsonb_typeof(p_payload->'guests') <> 'array' then
    raise exception 'Invalid RSVP payload';
  end if;

  update public."group" set
    email = coalesce(p_payload->>'email', email),
    address1 = coalesce(p_payload->>'address1', address1),
    address2 = coalesce(p_payload->>'address2', address2),
    city = coalesce(p_payload->>'city', city),
    state = coalesce(p_payload->>'state', state),
    postal = coalesce(p_payload->>'postal', postal),
    country = coalesce(p_payload->>'country', country),
    phone = coalesce(p_payload->>'phone', phone),
    message = coalesce(p_payload->>'message', message),
    "dietaryRestrictions" = coalesce(p_payload->>'dietaryRestrictions', "dietaryRestrictions"),
    edited_at = now()
  where group_id = v_group_id;

  for v_guest in select value from jsonb_array_elements(p_payload->'guests') loop
    v_guest_id := (v_guest->>'guest_id')::uuid;
    update public.guests set
      "firstName" = coalesce(v_guest->>'firstName', "firstName"),
      "lastName" = coalesce(v_guest->>'lastName', "lastName")
    where guest_id = v_guest_id and "groupId" = v_group_id;
    if not found then raise exception 'Guest is outside RSVP group'; end if;

    if jsonb_typeof(coalesce(v_guest->'event_responses', '[]'::jsonb)) <> 'array' then
      raise exception 'Invalid RSVP responses';
    end if;
    for v_response in select value from jsonb_array_elements(coalesce(v_guest->'event_responses', '[]'::jsonb)) loop
      v_event_id := (v_response->>'eventId')::uuid;
      if v_response->>'rsvp' not in ('No Response', 'Accepted', 'Declined') then
        raise exception 'Invalid RSVP response';
      end if;
      update public.event_responses set rsvp = v_response->>'rsvp'
      where "guestId" = v_guest_id and "eventId" = v_event_id;
      if not found then raise exception 'Event response does not exist'; end if;
    end loop;
  end loop;
  return true;
end;
$$;

revoke all on function public.submit_group_rsvp(text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_group_rsvp(text, jsonb) to service_role;

create or replace function public.list_rsvp_token_statuses()
returns table(group_id uuid, expires_at timestamptz, revoked_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_wedding_admin() then
    raise exception 'Administrator access required';
  end if;
  return query
    select distinct on (t.group_id) t.group_id, t.expires_at, t.revoked_at
    from public.rsvp_access_tokens t
    order by t.group_id, t.created_at desc;
end;
$$;
revoke all on function public.list_rsvp_token_statuses() from public, anon;
grant execute on function public.list_rsvp_token_statuses() to authenticated;
