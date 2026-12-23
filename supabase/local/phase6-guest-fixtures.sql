-- LOCAL ONLY. Creates exactly four clearly synthetic guests and no real RSVP.
-- Their individual links are generated from the authenticated admin dashboard.
begin;

do $$
begin
  if exists (
    select 1 from public.guests where guest_id in (
      '62000000-0000-4000-8000-000000000001','62000000-0000-4000-8000-000000000002',
      '62000000-0000-4000-8000-000000000003','62000000-0000-4000-8000-000000000004'
    ) and not (
      (guest_id='62000000-0000-4000-8000-000000000001' and "firstName"='Giulia' and "lastName"='Demo') or
      (guest_id='62000000-0000-4000-8000-000000000002' and "firstName"='Marco' and "lastName"='Demo') or
      (guest_id='62000000-0000-4000-8000-000000000003' and "firstName"='Luca' and "lastName"='Demo') or
      (guest_id='62000000-0000-4000-8000-000000000004' and "firstName"='Da definire' and "lastName"='Placeholder')
    )
  ) then raise exception 'Fixture guest ID collision; no data was changed'; end if;
end $$;

insert into public."group"(group_id) values
 ('61000000-0000-4000-8000-000000000001'),
 ('61000000-0000-4000-8000-000000000002'),
 ('61000000-0000-4000-8000-000000000003'),
 ('61000000-0000-4000-8000-000000000004')
on conflict (group_id) do nothing;

insert into public.guests(guest_id,"groupId","firstName","lastName","relationshipType",organization_group,is_active,greeting) values
 ('62000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000001','Giulia','Demo','Primary','Famiglia Demo',true,'Cara Giulia'),
 ('62000000-0000-4000-8000-000000000002','61000000-0000-4000-8000-000000000002','Marco','Demo','Primary','Famiglia Demo',true,'Caro Marco'),
 ('62000000-0000-4000-8000-000000000003','61000000-0000-4000-8000-000000000003','Luca','Demo','Primary','Amici Demo',true,'Caro Luca'),
 ('62000000-0000-4000-8000-000000000004','61000000-0000-4000-8000-000000000004','Da definire','Placeholder','Primary','Amici Demo',true,'Benvenuti!')
on conflict (guest_id) do update set
 "groupId"=excluded."groupId", "firstName"=excluded."firstName", "lastName"=excluded."lastName",
 "relationshipType"=excluded."relationshipType", organization_group=excluded.organization_group, is_active=true,
 greeting=coalesce(guests.greeting, excluded.greeting);

insert into public.event_responses("eventId","guestId",rsvp)
 select e.event_id,g.guest_id,'No Response'
 from public.event e cross join public.guests g
 where g.guest_id in (
   '62000000-0000-4000-8000-000000000001','62000000-0000-4000-8000-000000000002',
   '62000000-0000-4000-8000-000000000003','62000000-0000-4000-8000-000000000004'
 ) on conflict("guestId","eventId") do nothing;

commit;
