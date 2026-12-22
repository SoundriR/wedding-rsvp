import { NextRequest,NextResponse } from "next/server";
import { consumeRsvpRateLimit,readRsvpGuest,submitGuestRsvp } from "@spiel-wedding/database/rsvpService";
import { RSVP_TOKEN_PATTERN } from "@spiel-wedding/util/invitation";
import { getSameOrigin } from "@spiel-wedding/util/requestOrigin";
const fail=(status:number,error="Invito non valido o non più disponibile.")=>NextResponse.json({error},{status,headers});
const headers={"Cache-Control":"no-store","Referrer-Policy":"no-referrer"};
type Context={params:Promise<{token:string}>};
// Never put a new HTTPS invitation credential in a request path or query.
async function credential(req:NextRequest, context:Context) {
 const {token}=await context.params;
 if (token !== "access") return token;
 return /^Bearer ([a-f0-9]{64})$/i.exec(req.headers.get("authorization") || "")?.[1] || "";
}
async function guard(req:NextRequest,token:string,action:"read"|"submit"){
 if(!RSVP_TOKEN_PATTERN.test(token)) return fail(404);
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]??"unknown";
 if(!await consumeRsvpRateLimit(token,ip,action)) return fail(429,"Troppi tentativi. Riprova tra poco.");
}
export async function GET(req:NextRequest,context:Context){
 const token=await credential(req,context);
 try{
 const blocked=await guard(req,token,"read");if(blocked)return blocked;
 const data=await readRsvpGuest(token);
 return data?NextResponse.json(data,{headers}):fail(404);
 }catch{return fail(503,"Servizio non disponibile. Riprova.")}
}
export async function POST(req:NextRequest,context:Context){
 const token=await credential(req,context);
 if(!getSameOrigin(req))return fail(403);
 const bad=()=>fail(400,"Controlla le risposte.");
 try{
 const blocked=await guard(req,token,"submit");if(blocked)return blocked;
 if(Number(req.headers.get("content-length"))>262144)return fail(413);
 const raw=await req.text();if(raw.length>262144)return fail(413);
 const rows=JSON.parse(raw);
 if(!Array.isArray(rows)||!rows.length||rows.length>100||new Set(rows.map(r=>r?.id)).size!==rows.length)return bad();
 for(const r of rows){
 if(!r||typeof r.id!=="string"||!/^([a-f0-9]{8}-([a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(r.id)||
 !Number.isSafeInteger(r.revision)||r.revision<0||!["Accepted","Declined"].includes(r.status)||
 Object.keys(r).some(k=>!["status","id","revision","note"].includes(k))||
 ("note" in r&&(typeof r.note!=="string"||r.note.length>2000||r.status!=="Accepted")))return bad();
 }
 if(!await submitGuestRsvp(token,rows))return fail(404);
 return NextResponse.json({success:true},{headers});
 }catch(e){return e instanceof SyntaxError?bad():e instanceof Error && e.message==="RSVP conflict"?fail(409,"Risposta cambiata, termine passato o accesso revocato. Ricarica la pagina prima di riprovare."):fail(503,"Servizio non disponibile. Ricarica per verificare la risposta e riprova.")}
}
