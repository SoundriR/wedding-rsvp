import {headers} from "next/headers";
import WeddingHome from "../../WeddingHome";
import {consumeRsvpRateLimit,readRsvpGuest} from "@spiel-wedding/database/rsvpService";
import {Invitation,RSVP_TOKEN_PATTERN} from "@spiel-wedding/util/invitation";
export const metadata={title:"Roberto & Sara",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Invite({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 const ip=(await headers()).get("x-forwarded-for")?.split(",")[0]??"unknown";
 let invitation:Invitation|null=null;
 try {
   if (RSVP_TOKEN_PATTERN.test(token)) {
     if (!await consumeRsvpRateLimit(token,ip,"read")) throw new Error();
     invitation = await readRsvpGuest(token) as Invitation | null;
   }
 } catch {
   return <section role="alert">Servizio temporaneamente non disponibile. <a href="">Riprova tra poco</a></section>;
 }
 return <WeddingHome invitation={invitation??undefined} invalid={!invitation}/>;
}
