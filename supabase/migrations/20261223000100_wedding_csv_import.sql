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
  if person is null and exists(select from public.guests g
    where btrim(g."firstName",whitespace)=f
      and nullif(btrim(g."lastName",whitespace),'') is not distinct from l
      and btrim(g.greeting,whitespace)=sal
      and nullif(trim(g.organization_group),'') is not distinct from family
      and g.delegate=role_flag
      and g.overnight_stay=coalesce((x->>'overnight_stay')::boolean,false))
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

-- Store a receipt in the same transaction as the guests and archived links.
-- The receipt contains no names, greetings or invitation credentials.
create table public.wedding_import_receipts (
  fingerprint bytea primary key
);
alter table public.wedding_import_receipts enable row level security;
revoke all on public.wedding_import_receipts from public, anon, authenticated;

create function public.import_wedding_guests(p_rows jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  fingerprint bytea;
begin
  if not public.is_wedding_admin() or jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'Forbidden';
  end if;
  if jsonb_array_length(p_rows) not between 1 and 1000 or
     exists (select from jsonb_array_elements(p_rows) row_data where row_data ? 'guestId') then
    raise exception 'Invalid import';
  end if;

  select extensions.digest(convert_to(jsonb_agg(
    row_data - '{hash,ciphertext,iv,tag}'::text[] order by line
  )::text, 'UTF8'), 'sha256')
    into fingerprint
    from jsonb_array_elements(p_rows) with ordinality as rows(row_data, line);

  insert into public.wedding_import_receipts values (fingerprint) on conflict do nothing;
  if not found then return 'already_imported'; end if;

  perform public.manage_wedding(p_rows);
  return 'imported';
end $$;

revoke all on function public.import_wedding_guests(jsonb) from public, anon, authenticated;
grant execute on function public.import_wedding_guests(jsonb) to authenticated;
