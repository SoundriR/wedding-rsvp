-- LOCAL ONLY: removes exactly the synthetic RSVP demo fixtures.
begin;

delete from public.rsvp_access_tokens
where token_hash in (
  extensions.digest(convert_to(repeat('1', 64), 'UTF8'), 'sha256'),
  extensions.digest(convert_to(repeat('2', 64), 'UTF8'), 'sha256'),
  extensions.digest(convert_to(repeat('3', 64), 'UTF8'), 'sha256'),
  extensions.digest(convert_to(repeat('4', 64), 'UTF8'), 'sha256')
);

delete from public.event_responses
where "guestId" in (
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003'
);
delete from public.guests where guest_id in (
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003'
);
delete from public.event where event_id in (
  '30000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000002'
);
delete from public."group" where group_id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002'
);

commit;
