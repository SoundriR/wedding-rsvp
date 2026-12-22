import {beforeEach,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
const service=vi.hoisted(()=>({consumeRsvpRateLimit:vi.fn(),readRsvpGuest:vi.fn(),submitGuestRsvp:vi.fn()}));
vi.mock("@spiel-wedding/database/rsvpService",()=>service);
import {GET,POST} from "@spiel-wedding/app/api/rsvp/[token]/route";
const token="a".repeat(64), origin="http://127.0.0.1:3000";
const row={id:crypto.randomUUID(),revision:0,status:"Accepted"};
function call(input?:unknown,t=token,source=origin){
 const params=Promise.resolve({token:t});
 const req=new NextRequest(origin+"/api/rsvp/"+t,{method:input===undefined?"GET":"POST",headers:{origin:source,host:"127.0.0.1:3000"},body:typeof input==="string"?input:JSON.stringify(input)});
 return input===undefined?GET(req,{params}):POST(req,{params});
}
beforeEach(()=>{vi.resetAllMocks();service.consumeRsvpRateLimit.mockResolvedValue(true);service.submitGuestRsvp.mockResolvedValue(true)});
it("keeps the HTTPS bearer outside the URL on read and write",async()=>{
 const params=Promise.resolve({token:"access"});
 const url=origin+"/api/rsvp/access";
 const headers={authorization:"Bearer "+token,origin,host:"127.0.0.1:3000"};
 service.readRsvpGuest.mockResolvedValue({people:[row]});
 expect((await GET(new NextRequest(url,{headers}),{params})).status).toBe(200);
 expect(service.readRsvpGuest).toHaveBeenCalledWith(token);
 expect((await POST(new NextRequest(url,{headers,method:"POST",body:JSON.stringify([row])}),{params})).status).toBe(200);
 expect(service.submitGuestRsvp).toHaveBeenCalledWith(token,[row]);
});
it("rejects missing credentials and cross-origin bearer writes",async()=>{
 const params=Promise.resolve({token:"access"});
 const url=origin+"/api/rsvp/access";
 expect((await GET(new NextRequest(url),{params})).status).toBe(404);
 const headers={authorization:"Bearer "+token,origin:"https://other.invalid",host:"127.0.0.1:3000"};
 expect((await POST(new NextRequest(url,{headers,method:"POST",body:JSON.stringify([row])}),{params})).status).toBe(403);
 expect(service.submitGuestRsvp).not.toHaveBeenCalled();
});
it("returns the current person scope without caching",async()=>{
 const data={firstName:"Marco",people:[row]};service.readRsvpGuest.mockResolvedValue(data);
 const result=await call();expect(await result.json()).toEqual(data);expect(result.headers.get("cache-control")).toBe("no-store");
});
it.each(["bad","b".repeat(64),"c".repeat(64)])("rejects malformed or unavailable token %s",async t=>{expect((await call(undefined,t)).status).toBe(404);if(t==="bad")expect(service.readRsvpGuest).not.toHaveBeenCalled()});
it("enforces persistent rate limits",async()=>{service.consumeRsvpRateLimit.mockResolvedValue(false);expect((await call()).status).toBe(429)});
it("rejects foreign origins",async()=>{expect((await call([row],token,"https://other.invalid")).status).toBe(403)});
it("sends only selected rows to the scoped RPC",async()=>{expect((await call([row])).status).toBe(200);expect(service.submitGuestRsvp).toHaveBeenCalledWith(token,[row])});
it("reports stale, unauthorized or closed writes",async()=>{service.submitGuestRsvp.mockRejectedValue(Error("RSVP conflict"));expect((await call([row])).status).toBe(409)});
it("rejects revoked token at save",async()=>{service.submitGuestRsvp.mockResolvedValue(false);expect((await call([row])).status).toBe(404)});
it.each(["{",{},[],[row,row],[{...row,status:"No Response"}],[{...row,note:"x".repeat(2001)}],[{...row,eventId:row.id}],[{...row,delegate:true}],[{...row,overnight_stay:true}],[{...row,revision:-1}],Array(101).fill(row)].map(value=>({value})))("rejects invalid batches",async({value})=>{
 expect((await call(value)).status).toBe(400);expect(service.submitGuestRsvp).not.toHaveBeenCalled();
});

it("reports database outages", async () => {
  service.submitGuestRsvp.mockRejectedValue(new Error());
  expect((await call([row])).status).toBe(503);
});
