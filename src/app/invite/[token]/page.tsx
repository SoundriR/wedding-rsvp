import {headers} from "next/headers";
import WeddingHome from "../../WeddingHome";
import {consumeRsvpRateLimit,readRsvpGuest} from "@spiel-wedding/database/rsvpService";
import {Invitation,RSVP_TOKEN_PATTERN} from "@spiel-wedding/util/invitation";
export const metadata={title:"Roberto & Sara",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Invite({params:{token}}:{params:{token:string}}){
 const ip=headers().get("x-forwarded-for")?.split(",")[0]??"unknown";
 let invitation:Invitation|null=null;
 if(RSVP_TOKEN_PATTERN.test(token)&&await consumeRsvpRateLimit(token,ip,"read"))
   invitation=await readRsvpGuest(token) as Invitation|null;
 return <WeddingHome invitation={invitation??undefined} invalid={!invitation}/>;
}
