drop index public.wedding_delegate;

create function public.reset_wedding_rsvp(p_guest_id uuid, p_revision integer)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if public.is_wedding_admin() is not true then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  -- Same lock order as submit_guest_rsvp and manage_wedding.
  lock table public.guests in share row exclusive mode;
  update public.event_responses
     set rsvp = 'No Response', delegated_note = null, revision = revision + 1
   where "guestId" = p_guest_id and "eventId" = public.wedding_id()
     and revision = p_revision and rsvp in ('Accepted', 'Declined');
  if not found then return false; end if;

  update public.guests set dietary_restrictions = null where guest_id = p_guest_id;
  return true;
end $$;

revoke all on function public.reset_wedding_rsvp(uuid, integer) from public, anon, service_role;
grant execute on function public.reset_wedding_rsvp(uuid, integer) to authenticated;
notify pgrst, 'reload schema';
