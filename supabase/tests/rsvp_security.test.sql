begin;
select plan(35);

insert into public."group"(group_id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'party-a@example.test'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'party-b@example.test');
insert into public.guests(guest_id, "groupId", "firstName", "lastName", "relationshipType") values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Guest', 'One', 'Primary'),
  ('22222222-2222-4222-8222-222222222222', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Guest', 'Two', 'Partner'),
  ('33333333-3333-4333-8333-333333333333', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Other', 'Guest', 'Primary');
insert into public.event(event_id, title, auto_invite) values
  ('44444444-4444-4444-8444-444444444444', 'Ceremony', true),
  ('55555555-5555-4555-8555-555555555555', 'Reception', false);
insert into public.event_responses(response_id, "eventId", "guestId", rsvp) values
  ('66666666-6666-4666-8666-666666666661', '44444444-4444-4444-8444-444444444444', '11111111-1111-4111-8111-111111111111', 'No Response'),
  ('66666666-6666-4666-8666-666666666662', '55555555-5555-4555-8555-555555555555', '11111111-1111-4111-8111-111111111111', 'Accepted'),
  ('66666666-6666-4666-8666-666666666663', '44444444-4444-4444-8444-444444444444', '22222222-2222-4222-8222-222222222222', 'Declined'),
  ('66666666-6666-4666-8666-666666666664', '44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', 'Accepted');
insert into public.rsvp_access_tokens(token_hash, group_id, expires_at, revoked_at, guest_id) values
  (extensions.digest(convert_to(repeat('a', 64), 'UTF8'), 'sha256'), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', now() + interval '1 day', null, null),
  (extensions.digest(convert_to(repeat('g', 64), 'UTF8'), 'sha256'), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', now() + interval '1 day', null, '11111111-1111-4111-8111-111111111111'),
  (extensions.digest(convert_to(repeat('h', 64), 'UTF8'), 'sha256'), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', now() + interval '1 day', null, '22222222-2222-4222-8222-222222222222'),
  (extensions.digest(convert_to(repeat('e', 64), 'UTF8'), 'sha256'), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', now() - interval '1 day', null, null),
  (extensions.digest(convert_to(repeat('r', 64), 'UTF8'), 'sha256'), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', null, now(), null);

select ok(not has_function_privilege('anon', 'public.get_rsvp_group(text)', 'EXECUTE'), 'anon cannot invoke group read RPC directly');
select ok(not has_function_privilege('anon', 'public.submit_group_rsvp(text,jsonb)', 'EXECUTE'), 'anon cannot invoke RSVP write RPC directly');
select ok(not has_function_privilege('anon', 'public.issue_rsvp_token(uuid,timestamptz)', 'EXECUTE'), 'anon cannot invoke admin token issuance RPC');
select ok(not has_function_privilege('anon', 'public.get_rsvp_guest(text)', 'EXECUTE'), 'anon cannot invoke individual read RPC directly');
select ok(not has_function_privilege('anon', 'public.submit_guest_rsvp(text,jsonb)', 'EXECUTE'), 'anon cannot invoke individual write RPC directly');
select ok(not has_function_privilege('anon', 'public.issue_guest_rsvp_token(uuid,timestamptz)', 'EXECUTE'), 'anon cannot invoke individual token issuance RPC');

set local role service_role;
select is(jsonb_array_length(public.get_rsvp_group(repeat('a', 64))->'guests'), 2, 'valid token reads exactly its two existing guests');
select ok(jsonb_array_length(public.get_rsvp_group(repeat('a', 64))->'events') >= 2, 'group read includes configured events');
select is(public.get_rsvp_group(repeat('z', 64)), null::jsonb, 'unknown token returns no group');
select is(public.get_rsvp_group(repeat('e', 64)), null::jsonb, 'expired token returns no group');
select is(public.get_rsvp_group(repeat('r', 64)), null::jsonb, 'revoked token returns no group');
select is(public.get_rsvp_guest(repeat('g', 64))->'guest'->>'firstName', 'Guest', 'individual token reads only its named guest');
select is(jsonb_array_length(public.get_rsvp_guest(repeat('g', 64))->'events'), 2, 'individual token reads only that guest event responses');
select is(public.get_rsvp_guest(repeat('z', 64)), null::jsonb, 'individual token rejects an unknown token');
select is(public.submit_guest_rsvp(repeat('g', 64), '{"dietaryRestrictions":"Nut allergy","event_responses":[{"eventId":"44444444-4444-4444-8444-444444444444","rsvp":"Declined"}]}'::jsonb), true, 'individual token updates its own RSVP');
select is((select rsvp from public.event_responses where response_id='66666666-6666-4666-8666-666666666661'), 'Declined', 'individual RSVP is persisted');
select throws_ok(
  $$select public.submit_guest_rsvp(repeat('h', 64), '{"event_responses":[{"eventId":"55555555-5555-4555-8555-555555555555","rsvp":"Accepted"}]}'::jsonb)$$,
  'P0001', 'Event response does not exist', 'individual token cannot update another household member response'
);
select is((select rsvp from public.event_responses where response_id='66666666-6666-4666-8666-666666666662'), 'Accepted', 'cross-person attempt leaves the other guest response unchanged');

select is(
  public.submit_group_rsvp(repeat('a', 64), '{"dietaryRestrictions":"Vegetarian","guests":[{"guest_id":"11111111-1111-4111-8111-111111111111","event_responses":[{"eventId":"44444444-4444-4444-8444-444444444444","rsvp":"Accepted"},{"eventId":"55555555-5555-4555-8555-555555555555","rsvp":"Declined"}]},{"guest_id":"22222222-2222-4222-8222-222222222222","event_responses":[{"eventId":"44444444-4444-4444-8444-444444444444","rsvp":"Accepted"}]}]}'::jsonb),
  true,
  'valid token updates an existing RSVP response'
);
select is((select rsvp from public.event_responses where response_id = '66666666-6666-4666-8666-666666666661'), 'Accepted', 'saved response is persisted');
select is((select rsvp from public.event_responses where response_id = '66666666-6666-4666-8666-666666666662'), 'Declined', 'a response to another event is updated independently');
select is(public.get_rsvp_group(repeat('a', 64))->'group'->>'dietaryRestrictions', 'Vegetarian', 'group dietary note is stored and returned to its token holder');
select throws_ok(
  $$select public.submit_group_rsvp(repeat('a', 64), '{"guests":[{"guest_id":"33333333-3333-4333-8333-333333333333","event_responses":[]}]}'::jsonb)$$,
  'P0001', 'Guest is outside RSVP group', 'group A token cannot change group B guest'
);
select is((select rsvp from public.event_responses where response_id = '66666666-6666-4666-8666-666666666664'), 'Accepted', 'cross-group attempt leaves group B response unchanged');

select ok(public.consume_rsvp_rate_limit(repeat('q', 64), '192.0.2.1', 'submit'), 'first request is allowed');
select ok(public.consume_rsvp_rate_limit(repeat('q', 64), '192.0.2.1', 'submit'), 'second request is allowed');
select ok(public.consume_rsvp_rate_limit(repeat('q', 64), '192.0.2.1', 'submit'), 'third request is allowed');
select ok(public.consume_rsvp_rate_limit(repeat('q', 64), '192.0.2.1', 'submit'), 'fourth request is allowed');
select ok(public.consume_rsvp_rate_limit(repeat('q', 64), '192.0.2.1', 'submit'), 'fifth request is allowed');
select ok(not public.consume_rsvp_rate_limit(repeat('q', 64), '192.0.2.1', 'submit'), 'sixth request is rate limited');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"app_metadata":{"role":"guest"}}';
select is((select count(*)::integer from public."group"), 0, 'non-admin users cannot read invitation groups');
select is((select count(*)::integer from public.guests), 0, 'non-admin users cannot read guest names');
select is((select count(*)::integer from public.event_responses), 0, 'non-admin users cannot read RSVP responses');
select is((select count(*)::integer from public.rsvp_access_tokens), 0, 'non-admin users cannot read token records');
select throws_ok(
  $$select public.issue_rsvp_token('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', now() + interval '1 day')$$,
  'P0001', 'Administrator access required', 'authenticated non-admin cannot issue a token'
);

select * from finish();
rollback;
