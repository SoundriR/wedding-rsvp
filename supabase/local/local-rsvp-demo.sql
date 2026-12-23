-- LOCAL ONLY: synthetic guests and known tokens for invitation UI testing.
-- Apply only to the local Supabase container, never to a linked/remote project.
begin;

delete from public.rsvp_access_tokens
where token_hash in (
  extensions.digest(convert_to(repeat('a', 64), 'UTF8'), 'sha256'),
  extensions.digest(convert_to(repeat('b', 64), 'UTF8'), 'sha256'),
  extensions.digest(convert_to(repeat('c', 64), 'UTF8'), 'sha256'),
  extensions.digest(convert_to(repeat('d', 64), 'UTF8'), 'sha256')
);

insert into public."group" (group_id, "dietaryRestrictions") values
  ('10000000-0000-4000-8000-000000000001', null),
  ('10000000-0000-4000-8000-000000000002', 'Vegetariano')
on conflict (group_id) do update set "dietaryRestrictions" = excluded."dietaryRestrictions";

insert into public.event (event_id, title, date, time, location, "order", emoji) values
  ('30000000-0000-4000-8000-000000000001', 'Cerimonia · demo', date '2027-06-02', '11:00', 'Location demo', 1, '💍'),
  ('30000000-0000-4000-8000-000000000002', 'Festa · demo', date '2027-06-02', '13:00', 'Location demo', 2, '🥂')
on conflict (event_id) do update set
  title = excluded.title, date = excluded.date, time = excluded.time,
  location = excluded.location, "order" = excluded."order", emoji = excluded.emoji;

insert into public.guests (guest_id, "groupId", "firstName", "lastName", "nameUnknown", "relationshipType", greeting) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Giulia', 'Demo', false, 'Primary', 'Cara Giulia'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Marco', 'Demo', false, 'Partner', 'Caro Marco'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'Luca', 'Invitato', false, 'Primary', 'Caro Luca')
on conflict (guest_id) do update set
  "groupId" = excluded."groupId", "firstName" = excluded."firstName",
  "lastName" = excluded."lastName", "nameUnknown" = excluded."nameUnknown",
  "relationshipType" = excluded."relationshipType",
  greeting = coalesce(guests.greeting, excluded.greeting);

insert into public.event_responses (response_id, "eventId", "guestId", rsvp) values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'No Response'),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'No Response'),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'No Response'),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'No Response'),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'No Response')
on conflict ("guestId", "eventId") do update set rsvp = excluded.rsvp;

insert into public.rsvp_access_tokens (token_hash, group_id, expires_at, revoked_at) values
  (extensions.digest(convert_to(repeat('1', 64), 'UTF8'), 'sha256'), '10000000-0000-4000-8000-000000000001', timestamptz '2027-05-01 00:00:00+02:00', null),
  (extensions.digest(convert_to(repeat('2', 64), 'UTF8'), 'sha256'), '10000000-0000-4000-8000-000000000002', timestamptz '2027-05-01 00:00:00+02:00', null),
  (extensions.digest(convert_to(repeat('3', 64), 'UTF8'), 'sha256'), '10000000-0000-4000-8000-000000000001', timestamptz '2020-01-01 00:00:00+00:00', null),
  (extensions.digest(convert_to(repeat('4', 64), 'UTF8'), 'sha256'), '10000000-0000-4000-8000-000000000002', timestamptz '2027-05-01 00:00:00+02:00', now())
on conflict (token_hash) do update set
  group_id = excluded.group_id, expires_at = excluded.expires_at,
  revoked_at = excluded.revoked_at;

commit;
