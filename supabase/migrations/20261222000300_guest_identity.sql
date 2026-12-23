-- Keep nullable surnames and use the complete greeting verbatim. Existing grants are retained.
create or replace function public.list_guest_rsvp_statuses() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.is_wedding_admin() then raise exception 'Forbidden'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object(
 'guest_id',g.guest_id,'firstName',coalesce(g."firstName",''),'lastName',nullif(trim(g."lastName"),''),
 'group',coalesce(g.organization_group,''),'delegate',g.delegate,'overnight_stay',g.overnight_stay,'greeting',coalesce(g.greeting,''),'is_active',g.is_active,
 'status',r.rsvp,'review',r.review,'revision',r.revision,'notes',concat_ws(' / ',nullif(g.dietary_restrictions,''),r.delegated_note),
 'history',case when r.review then concat_ws(' · ',h."dietaryRestrictions",(select string_agg(e.title||' '||old.rsvp,', ') from public.event_responses old join public.event e on e.event_id=old."eventId" where old."guestId"=g.guest_id and e.event_id<>public.wedding_id())) end
 ) order by nullif(trim(g."lastName"),'') nulls last,g."firstName",g.guest_id),'[]') from public.guests g join public."group" h on h.group_id=g."groupId"
 join public.event_responses r on r."guestId"=g.guest_id and r."eventId"=public.wedding_id());
end $$;

create or replace function public.manage_wedding(p_rows jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare
 x jsonb; person uuid; household uuid; f text; l text; sal text; family text; role_flag boolean;
 -- Match String.trim() at the application boundary, including nonbreaking spaces.
 whitespace constant text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
begin
 if not public.is_wedding_admin() or jsonb_array_length(p_rows) not between 1 and 1000 then raise exception 'Forbidden'; end if;
 lock table public.guests in share row exclusive mode;
 for x in select value from jsonb_array_elements(p_rows) loop
  f:=btrim(x->>'firstName',whitespace); l:=nullif(btrim(x->>'lastName',whitespace),'');
  sal:=nullif(btrim(x->>'greeting',whitespace),'');
  family:=nullif(trim(x->>'group'),'');
  role_flag:=(x->>'delegate')::boolean;
  person:=(x->>'guestId')::uuid;
  if coalesce(length(f),0) not between 1 and 100 or length(l)>100 or sal is null
    or jsonb_typeof(x->'firstName') is distinct from 'string'
    or coalesce(jsonb_typeof(x->'lastName'),'null') not in ('string','null')
    or jsonb_typeof(x->'greeting') is distinct from 'string'
    or length(family)>200 or jsonb_typeof(x->'delegate') is distinct from 'boolean'
    or (x ? 'overnight_stay' and jsonb_typeof(x->'overnight_stay') is distinct from 'boolean')
    or (role_flag and family is null) then raise exception 'Invalid row'; end if;
  if exists(select from public.guests g
    where lower(btrim(g."firstName",whitespace))=lower(f)
      and lower(nullif(btrim(g."lastName",whitespace),'')) is not distinct from lower(l)
      and g.guest_id is distinct from person)
    then raise exception 'Duplicate'; end if;
  if person is null then
   insert into public."group" default values returning group_id into household;
   insert into public.guests("groupId","firstName","lastName","relationshipType",organization_group,greeting,delegate,overnight_stay)
    values(household,f,l,'Primary',family,sal,role_flag,coalesce((x->>'overnight_stay')::boolean,false)) returning guest_id into person;
   insert into public.rsvp_access_tokens(guest_id,group_id,token_hash,token_ciphertext,token_iv,token_tag)
    values(person,household,decode(x->>'hash','hex'),x->>'ciphertext',x->>'iv',x->>'tag');
  else
   update public.guests set "firstName"=f,"lastName"=l,greeting=sal,organization_group=family,delegate=role_flag,
    overnight_stay=coalesce((x->>'overnight_stay')::boolean,overnight_stay) where guest_id=person;
   if not found then raise exception 'Missing'; end if;
   if x->>'resolve' in ('Accepted','Declined','No Response') then
    update public.event_responses set rsvp=x->>'resolve',review=false,revision=revision+1 where "guestId"=person and "eventId"=public.wedding_id() and review and revision=(x->>'revision')::int;
    if not found then raise exception 'Conflict'; end if;
   end if;
  end if;
 end loop;
 return true;
end $$;

-- The benefit belongs only to the bearer, never to delegated people.
create or replace function public.get_rsvp_guest(p_token text) returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('overnight_stay',a.overnight_stay,'firstName',a."firstName",'greeting',a.greeting,'people',
 jsonb_agg(jsonb_build_object('id',s.target,'self',s.actor=s.target,'name',concat_ws(' ',nullif(trim(g."firstName"),''),nullif(trim(g."lastName"),'')),
 'status',r.rsvp,'revision',r.revision,'open',public.wedding_open(r.rsvp,now()),
 'note',case when s.actor=s.target then g.dietary_restrictions end)
 order by (s.actor=s.target) desc,g."lastName",g."firstName"))
 from public.wedding_scope(p_token) s join public.guests a on a.guest_id=s.actor join public.guests g on g.guest_id=s.target
 join public.event_responses r on r."guestId"=s.target and r."eventId"=public.wedding_id()
 group by a.guest_id
$$;
