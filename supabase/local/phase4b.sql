update public.guests g set greeting=d.sal,delegate=d.ref,organization_group=d.family
from (values ('Marco','Rossi','Caro',true,'Demo Rossi-Bianchi'),('Giulia','Bianchi','Cara',false,'Demo Rossi-Bianchi'),
 ('Luca','Verdi','Caro',false,null),('Francesca','Neri','Cara',false,'Demo Neri')) d(f,l,sal,ref,family)
where g."firstName"=d.f and g."lastName"=d.l and g.organization_group in ('Demo Rossi-Bianchi','Demo Verdi','Demo Neri') and g.greeting is null;
