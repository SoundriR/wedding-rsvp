-- The old shared capability cannot authenticate a named individual.
revoke execute on function public.get_rsvp_group(text),public.submit_group_rsvp(text,jsonb),
 public.issue_rsvp_token(uuid,timestamptz) from public,anon,authenticated,service_role;

create function public.wedding_open(state text, at_time timestamptz) returns boolean language sql immutable as $$
 select at_time at time zone 'Europe/Rome' < case when state='No Response' then timestamp '2027-05-01' else timestamp '2027-05-03' end
$$;
create function public.wedding_scope(bearer text)
 returns table(actor uuid,target uuid) language sql stable set search_path='' as $$
 select a.guest_id,b.guest_id from public.rsvp_access_tokens t join public.guests a on a.guest_id=t.guest_id
 join public.guests b on b.guest_id=a.guest_id or (a.delegate and lower(trim(a.organization_group))=lower(trim(b.organization_group)))
 where t.token_hash=extensions.digest(convert_to(bearer,'UTF8'),'sha256') and t.revoked_at is null
 and (t.expires_at is null or t.expires_at>now()) and a.is_active and b.is_active
$$;
revoke all on function public.wedding_scope(text) from public,anon,authenticated;
create or replace function public.get_rsvp_guest(p_token text) returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('firstName',a."firstName",'greeting',coalesce(a.greeting,'Ciao'),'people',
 jsonb_agg(jsonb_build_object('id',s.target,'self',s.actor=s.target,'name',concat_ws(' ',g."firstName",g."lastName"),
 'status',r.rsvp,'revision',r.revision,'open',public.wedding_open(r.rsvp,now()),
 'note',case when s.actor=s.target then g.dietary_restrictions end)
 order by (s.actor=s.target) desc,g."lastName",g."firstName"))
 from public.wedding_scope(p_token) s join public.guests a on a.guest_id=s.actor join public.guests g on g.guest_id=s.target
 join public.event_responses r on r."guestId"=s.target and r."eventId"=public.wedding_id()
 group by a.guest_id
$$;

create or replace function public.submit_guest_rsvp(p_token text,p_payload jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare item jsonb; person uuid; own boolean; answer text; note text; seen uuid[]:='{}';
begin
 if jsonb_typeof(p_payload) is distinct from 'array' or jsonb_array_length(p_payload) not between 1 and 100 then raise exception 'Invalid'; end if;
 -- Serialize scope changes and revocations with the check and write.
 lock table public.guests in share row exclusive mode;
 lock table public.rsvp_access_tokens in share mode;
 for item in select value from jsonb_array_elements(p_payload) loop
  person:=(item->>'id')::uuid; answer:=item->>'status'; note:=trim(item->>'note');
  if person is null or person=any(seen) or answer is null or answer not in ('Accepted','Declined')
    or item-array['id','status','revision','note']<>'{}'::jsonb or length(note)>2000
    or (item?'note' and (jsonb_typeof(item->'note')<>'string' or answer<>'Accepted')) then raise exception 'Invalid'; end if;
  seen:=array_append(seen,person);
  select actor=target into own from public.wedding_scope(p_token) where target=person;
  if not found then raise exception 'Forbidden'; end if;
  update public.event_responses set rsvp=answer,revision=revision+1,review=false,
    delegated_note=case when not own and note<>'' then note when own and note is not null then null else delegated_note end
    where "guestId"=person and "eventId"=public.wedding_id() and revision=(item->>'revision')::int and public.wedding_open(rsvp,clock_timestamp());
  if not found then raise exception 'Conflict'; end if;
  if own and note is not null then update public.guests set dietary_restrictions=note where guest_id=person; end if;
 end loop;
 return true;
end $$;
notify pgrst,'reload schema';
