alter table public.guests add column greeting text, add column delegate boolean not null default false,
 add constraint delegate_has_group check(not delegate or nullif(trim(organization_group),'') is not null);
create unique index wedding_delegate on public.guests(lower(trim(organization_group))) where delegate and is_active;

create function public.wedding_id() returns uuid language sql immutable as $$
 select '20270602-1600-4000-8000-000000000001'::uuid
$$;
insert into public.event(event_id,title,date,time,location,auto_invite)
 values(public.wedding_id(),'Matrimonio','2027-06-02','16:00','Tenuta La Quassa',false);
alter table public.event_responses add column revision integer not null default 0,
 add column review boolean not null default false, add column delegated_note text;

-- A missing historical row alongside a response is ambiguous too.
with history as (
 select g.guest_id, count(distinct er.rsvp) as states, min(er.rsvp) as answer,
 count(er.rsvp) as n, bool_or(er.rsvp in ('Accepted','Declined')) as answered,
 nullif(trim(h."dietaryRestrictions"),'') is not null as group_note
 from public.guests g join public."group" h on h.group_id=g."groupId"
 left join public.event_responses er on er."guestId"=g.guest_id
 group by g.guest_id,h.group_id
), conversion as (
 select *, group_note or states>1 or (coalesce(answered,false) and n<>(select count(*) from public.event where event_id<>public.wedding_id())) as ambiguous from history
)
insert into public.event_responses("guestId","eventId",rsvp,review)
 select guest_id,public.wedding_id(),case when ambiguous then 'No Response' else coalesce(answer,'No Response') end,ambiguous from conversion;

create function public.init_wedding() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.event_responses("guestId","eventId",rsvp) values(new.guest_id,public.wedding_id(),'No Response');
 return new;
end $$;
create trigger init_wedding after insert on public.guests for each row execute function public.init_wedding();

create or replace function public.list_guest_rsvp_statuses() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.is_wedding_admin() then raise exception 'Forbidden'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object(
 'guest_id',g.guest_id,'firstName',coalesce(g."firstName",''),'lastName',coalesce(g."lastName",''),
 'group',coalesce(g.organization_group,''),'delegate',g.delegate,'greeting',coalesce(g.greeting,''),'is_active',g.is_active,
 'status',r.rsvp,'review',r.review,'revision',r.revision,'notes',concat_ws(' / ',nullif(g.dietary_restrictions,''),r.delegated_note),
 'history',case when r.review then concat_ws(' · ',h."dietaryRestrictions",(select string_agg(e.title||' '||old.rsvp,', ') from public.event_responses old join public.event e on e.event_id=old."eventId" where old."guestId"=g.guest_id and e.event_id<>public.wedding_id())) end
 ) order by g."lastName",g."firstName"),'[]') from public.guests g join public."group" h on h.group_id=g."groupId"
 join public.event_responses r on r."guestId"=g.guest_id and r."eventId"=public.wedding_id());
end $$;

revoke execute on function public.admin_update_guest(uuid,text,text,text) from public,anon,authenticated;
create function public.manage_wedding(p_rows jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare x jsonb; person uuid; household uuid; f text; l text; sal text; family text; role_flag boolean;
begin
 if not public.is_wedding_admin() or jsonb_array_length(p_rows) not between 1 and 1000 then raise exception 'Forbidden'; end if;
 lock table public.guests in share row exclusive mode;
 for x in select value from jsonb_array_elements(p_rows) loop
  f:=trim(x->>'firstName'); l:=trim(x->>'lastName'); sal:=trim(x->>'greeting'); family:=nullif(trim(x->>'group'),'');
  role_flag:=(x->>'delegate')::boolean;
  person:=(x->>'guestId')::uuid;
  if coalesce(length(f),0) not between 1 and 100 or coalesce(length(l),0) not between 1 and 100 or coalesce(length(sal),0) not between 1 and 80
    or position(',' in sal)>0 or length(family)>200 or jsonb_typeof(x->'delegate') is distinct from 'boolean'
    or (role_flag and family is null) then raise exception 'Invalid row'; end if;
  if exists(select from public.guests g where lower(trim(g."firstName"))=lower(f) and lower(trim(g."lastName"))=lower(l) and g.guest_id is distinct from person)
    then raise exception 'Duplicate'; end if;
  if person is null then
   insert into public."group" default values returning group_id into household;
   insert into public.guests("groupId","firstName","lastName","relationshipType",organization_group,greeting,delegate)
    values(household,f,l,'Primary',family,sal,role_flag) returning guest_id into person;
   insert into public.rsvp_access_tokens(guest_id,group_id,token_hash,token_ciphertext,token_iv,token_tag)
    values(person,household,decode(x->>'hash','hex'),x->>'ciphertext',x->>'iv',x->>'tag');
  else
   update public.guests set "firstName"=f,"lastName"=l,greeting=sal,organization_group=family,delegate=role_flag where guest_id=person;
   if not found then raise exception 'Missing'; end if;
   if x->>'resolve' in ('Accepted','Declined','No Response') then
    update public.event_responses set rsvp=x->>'resolve',review=false,revision=revision+1 where "guestId"=person and "eventId"=public.wedding_id() and review and revision=(x->>'revision')::int;
    if not found then raise exception 'Conflict'; end if;
   end if;
  end if;
 end loop;
 return true;
end $$;
revoke all on function public.manage_wedding(jsonb) from public,anon;
grant execute on function public.manage_wedding(jsonb) to authenticated;
revoke execute on function public.admin_import_guests(jsonb) from public,anon,authenticated;
