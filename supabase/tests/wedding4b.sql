begin;
set local request.jwt.claims='{"app_metadata":{"role":"admin"}}';
do $$
declare m uuid; g uuid; l uuid; a text; b text; x jsonb; y jsonb; batch jsonb;
begin
 m:=gen_random_uuid(); g:=gen_random_uuid(); l:=gen_random_uuid();
 insert into public."group"(group_id,email) values(m,m||'@example.test');
 insert into guests(guest_id,"groupId","firstName","lastName","relationshipType",organization_group,delegate,greeting)
 values (m,m,'Marco','Demo','Primary',m::text,true,'Caro Marco'),
 (g,m,'Giulia','Demo','Primary',m::text,false,'Cara Giulia'),
 (l,m,'Luca','Demo','Primary',null,false,'Caro Luca');
 a:=issue_guest_rsvp_token(m); b:=issue_guest_rsvp_token(g);
 assert jsonb_array_length(get_rsvp_guest(a)->'people')=2;
 assert jsonb_array_length(get_rsvp_guest(b)->'people')=1;
 assert get_rsvp_guest(issue_guest_rsvp_token(l))->>'greeting'='Caro Luca';
 update event_responses set revision=0,rsvp='No Response' where "eventId"=wedding_id() and "guestId" in(m,g);
 x:=jsonb_build_object('id',g,'status','Accepted','revision',0,'note','test');
 y:=jsonb_build_object('id',m,'status','Declined','revision',0);
 perform submit_guest_rsvp(a,jsonb_build_array(x));
 assert get_rsvp_guest(a)#>>'{people,0,status}'='No Response';
 perform submit_guest_rsvp(b,jsonb_build_array(x||'{"revision":1,"note":"private"}'));
 assert get_rsvp_guest(a)::text not like '%private%';
 foreach batch in array array[jsonb_build_array(y,x),jsonb_build_array(y,x||jsonb_build_object('id',l))] loop
  begin perform submit_guest_rsvp(a,batch); assert false; exception when raise_exception then null; end;
  assert get_rsvp_guest(a)#>>'{people,0,status}'='No Response';
 end loop;
 begin perform submit_guest_rsvp(b,jsonb_build_array(y)); assert false; exception when raise_exception then null; end;
 perform submit_guest_rsvp(a,jsonb_build_array(x||'{"revision":2}'));
 assert get_rsvp_guest(b)::text like '%private%';
 update guests set delegate=false where guest_id=m;
 assert jsonb_array_length(get_rsvp_guest(a)->'people')=1;
 update guests set delegate=true where guest_id=m;
 update guests set organization_group=null where guest_id=g;
 assert jsonb_array_length(get_rsvp_guest(a)->'people')=1;
 update rsvp_access_tokens set revoked_at=now() where guest_id=m;
 assert get_rsvp_guest(a) is null;
 assert wedding_open('No Response','2027-04-30 21:59:59Z') and not wedding_open('No Response','2027-04-30 22:00Z');
 assert wedding_open('Accepted','2027-05-02 21:59:59Z') and not wedding_open('Declined','2027-05-02 22:00Z');
 batch:='[{"firstName":"Fittizio","lastName":"Prova4B","greeting":"Caro Fittizio","group":"Demo Rossi-Bianchi","delegate":true,"hash":"0123","iv":"test","tag":"test","ciphertext":"test"}]';
 batch:=jsonb_set(batch,'{0,group}',to_jsonb(m::text));
 perform manage_wedding(batch);
 begin perform manage_wedding(batch); assert false; exception when raise_exception then null; end;
 assert (select count(*) from guests where organization_group=m::text and delegate)=2;
 assert not has_function_privilege('anon','public.submit_guest_rsvp(text,jsonb)','execute');
 assert not has_function_privilege('service_role','public.submit_group_rsvp(text,jsonb)','execute');
 assert (select count(*) from event_responses where "eventId"=wedding_id())=(select count(*) from guests);
end $$;
rollback;
