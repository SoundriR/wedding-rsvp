update public.guests g set greeting=d.sal,delegate=d.ref,organization_group=d.family
from (values ('Marco','Rossi','Caro Marco',true,'Demo Rossi-Bianchi'),('Giulia','Bianchi','Cara Giulia',false,'Demo Rossi-Bianchi'),
 ('Luca','Verdi','Caro Luca',false,null),('Francesca','Neri','Cara Francesca',false,'Demo Neri')) d(f,l,sal,ref,family)
where g."firstName"=d.f and g."lastName"=d.l and g.organization_group in ('Demo Rossi-Bianchi','Demo Verdi','Demo Neri') and g.greeting is null;
