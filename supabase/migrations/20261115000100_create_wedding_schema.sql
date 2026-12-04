-- Initial schema for the Roberto & Sara wedding site.
-- Column names used by the existing application are kept where practical.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table public."group" (
  group_id uuid primary key default gen_random_uuid(),
  email text,
  affiliation text,
  address1 text,
  address2 text,
  city text,
  state text,
  postal text,
  country text,
  phone text,
  "table" text,
  invited boolean not null default false,
  "inviteSent" boolean not null default false,
  "saveTheDateSent" boolean not null default false,
  message text,
  "dietaryRestrictions" text,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

create table public.guests (
  guest_id uuid primary key default gen_random_uuid(),
  "groupId" uuid not null references public."group"(group_id) on delete cascade,
  title text,
  "firstName" text,
  "lastName" text,
  "nameUnknown" boolean not null default false,
  "relationshipType" text,
  "createdAt" timestamptz default now(),
  constraint guests_relationship_type_check
    check ("relationshipType" is null or "relationshipType" in ('Primary', 'Partner', 'Child'))
);
create index guests_group_id_idx on public.guests("groupId");

create table public.event (
  event_id uuid primary key default gen_random_uuid(),
  title text,
  date date,
  time text,
  address1 text,
  address2 text,
  city text,
  state text,
  postal text,
  location text,
  "order" integer,
  auto_invite boolean not null default false,
  emoji text,
  "imageUrl" text,
  attire text,
  created_at timestamptz not null default now()
);
create index event_order_idx on public.event("order");

create table public.event_responses (
  response_id uuid primary key default gen_random_uuid(),
  "eventId" uuid not null references public.event(event_id) on delete cascade,
  "guestId" uuid not null references public.guests(guest_id) on delete cascade,
  rsvp text not null default 'No Response',
  created_at timestamptz not null default now(),
  constraint event_responses_guest_event_unique unique ("guestId", "eventId"),
  constraint event_responses_rsvp_check
    check (rsvp in ('No Response', 'Accepted', 'Declined'))
);
create index event_responses_event_id_idx on public.event_responses("eventId");

create table public.faq (
  faq_id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text,
  position integer not null default 0,
  element text,
  constraint faq_element_check
    check (element is null or element in ('dark-mode-toggle', 'color-palette', 'dress-code'))
);
create index faq_position_idx on public.faq(position);

create table public.gallery (
  gallery_id uuid primary key default gen_random_uuid(),
  caption text,
  "imagePath" text not null,
  "isVisible" boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.guestbook (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null,
  message text,
  "isVisible" boolean not null default false,
  "createdAt" timestamptz not null default now(),
  "editedAt" timestamptz
);
create index guestbook_visible_created_idx on public.guestbook("createdAt" desc) where "isVisible";

create table public.guest_uploaded_images (
  file_id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  file_name text not null unique,
  mime_type text not null,
  downloads integer not null default 0 check (downloads >= 0),
  likes integer not null default 0 check (likes >= 0),
  created_at timestamptz default now(),
  image_tag text
);
create index guest_uploaded_images_created_idx on public.guest_uploaded_images(created_at desc);

create table public.guest_image_comments (
  comment_id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.guest_uploaded_images(file_id) on delete cascade,
  first_name text not null,
  last_name text not null,
  message text not null,
  likes integer not null default 0 check (likes >= 0),
  created_at timestamptz not null default now()
);
create index guest_image_comments_file_created_idx on public.guest_image_comments(file_id, created_at desc);

-- A token hash is used instead of storing bearer tokens in plaintext.
create table public.rsvp_access_tokens (
  token_hash bytea primary key,
  group_id uuid not null references public."group"(group_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);
create index rsvp_access_tokens_group_id_idx on public.rsvp_access_tokens(group_id);

-- Narrow, token-scoped read API for the public RSVP flow. The raw token is
-- supplied by the application; only its SHA-256 digest is persisted.
create or replace function public.get_rsvp_group(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'group', to_jsonb(g) - 'invited' - 'inviteSent' - 'saveTheDateSent' - 'affiliation',
    'guests', coalesce((
      select jsonb_agg(to_jsonb(gu) || jsonb_build_object(
        'event_responses', coalesce((
          select jsonb_agg(to_jsonb(er)) from public.event_responses er
          where er."guestId" = gu.guest_id
        ), '[]'::jsonb)
      ) order by gu."createdAt", gu.guest_id)
      from public.guests gu where gu."groupId" = g.group_id
    ), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(to_jsonb(e) order by e."order", e.event_id)
      from public.event e), '[]'::jsonb)
  )
  from public.rsvp_access_tokens t
  join public."group" g on g.group_id = t.group_id
  where t.token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
    and t.revoked_at is null
    and (t.expires_at is null or t.expires_at > now());
$$;

-- RSVP update accepts only fields used by the current form and only guest and
-- response IDs belonging to the token's group. It cannot create/delete guests.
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
    email = p_payload->>'email', address1 = p_payload->>'address1',
    address2 = p_payload->>'address2', city = p_payload->>'city',
    state = p_payload->>'state', postal = p_payload->>'postal',
    country = p_payload->>'country', phone = p_payload->>'phone',
    message = p_payload->>'message', "dietaryRestrictions" = p_payload->>'dietaryRestrictions',
    edited_at = now()
  where group_id = v_group_id;

  for v_guest in select value from jsonb_array_elements(p_payload->'guests') loop
    v_guest_id := (v_guest->>'guest_id')::uuid;
    update public.guests set "firstName" = v_guest->>'firstName', "lastName" = v_guest->>'lastName'
    where guest_id = v_guest_id and "groupId" = v_group_id;
    if not found then raise exception 'Guest is outside RSVP group'; end if;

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

revoke all on function public.get_rsvp_group(text) from public;
revoke all on function public.submit_group_rsvp(text, jsonb) from public;
grant execute on function public.get_rsvp_group(text) to anon, authenticated;
grant execute on function public.submit_group_rsvp(text, jsonb) to anon, authenticated;

