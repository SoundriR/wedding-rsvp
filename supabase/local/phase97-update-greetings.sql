-- LOCAL ONLY. Match the observed fixture IDs and exact old greetings.
begin;
update public.guests g set greeting=d.new_greeting
from (values
 ('e25b9b42-2e3a-4d06-b1e1-cc9e512a5a50','Cara','Cara Aurora'),
 ('12ec8052-bc16-43db-a8e8-032c9412ba9b','Cara','Cara Francesca'),
 ('cc8d79fe-fb54-482a-807b-09deda92a126','Cara','Cara Alessandra Maria Vittoria Ludovica'),
 ('91d9f855-58fd-4acc-afcc-c03f4552d4ba','Cara','Cara Giulia'),
 ('9d4915d2-edeb-44ef-9991-6d556729173a','Caro','Caro Bruno'),
 ('f7891fc5-1579-41f3-98d8-d220c1581a4f','Caro','Caro Luca'),
 ('96e95731-0d67-4287-9556-e4bdde2c6123','Caro','Caro Marco')
) d(id,old_greeting,new_greeting)
where g.guest_id=d.id::uuid and g.greeting=d.old_greeting;
commit;
