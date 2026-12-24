import {act} from "react";
import {createRoot,Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import Attendance from "../app/Attendance";
import {Person, type WeddingGift} from "../util/invitation";

const marco:Person={id:"m",name:"Marco Rossi",self:true,status:"No Response",open:true,revision:0,note:null};
const giulia:Person={...marco,id:"g",name:"Giulia Bianchi",self:false};
const demoGift:WeddingGift={iban:"IT00X0000000000000000000000",accountHolder:"Intestatario di esempio",demo:true};
const request=vi.fn();
let root:Root;
let host:HTMLDivElement;
beforeEach(()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.stubGlobal("fetch",request.mockReset());
  vi.stubGlobal("requestAnimationFrame",vi.fn());
  host=document.createElement("div");
  document.body.append(host);
  root=createRoot(host);
});
afterEach(()=>{
  act(()=>root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function show(people:Person[],firstName="Marco", initialGift?:WeddingGift){
  act(()=>root.render(<Attendance initial={people} firstName={firstName} initialGift={initialGift}/>));
}
function choose(index:number){
  act(()=>host.querySelectorAll("input")[index].click());
}
async function click(text:string){
  const button=Array.from(host.querySelectorAll("button")).find(b=>b.textContent===text)!;
  await act(async()=>button.click());
}
function saved(...people:Person[]){
  request.mockResolvedValueOnce({ok:true}).mockResolvedValueOnce({ok:true,json:async()=>({people})});
}
const title=()=>host.querySelector("h2")!;
const payload=()=>JSON.parse(request.mock.calls[0][1].body);

it("aggiorna la dedica solo dalla rilettura autorizzata, anche dopo più modifiche", async () => {
  const confirmed: Person = {...marco, status:"Accepted", revision:1};
  show([marco]);
  choose(0);
  request.mockResolvedValueOnce({ok:true})
    .mockResolvedValueOnce({ok:true,json:async()=>({people:[confirmed],weddingGift:demoGift})});
  await click("Invia risposta");
  expect(host.querySelector("#rsvp")?.nextElementSibling?.textContent).toContain("Un pensiero per noi");
  expect(host.textContent).not.toContain("Intestatario di esempio");
  await click("Coordinate per il bonifico");
  expect(host.textContent).toContain("IBAN dimostrativo non valido");
  await click("Modifica risposta");
  choose(1);
  const declined: Person = {...confirmed,status:"Declined",revision:2};
  request.mockResolvedValueOnce({ok:true}).mockResolvedValueOnce({
    ok:true,json:async()=>({people:[declined],weddingGift:demoGift}),
  });
  await click("Salva modifiche");
  expect(host.textContent).toContain("Un pensiero per noi");
  expect(host.textContent).not.toContain("· tu");
  await click("Modifica risposta");
  choose(0);
  request.mockResolvedValueOnce({ok:true}).mockResolvedValueOnce({
    ok:true,json:async()=>({people:[{...confirmed,revision:3}],weddingGift:demoGift}),
  });
  await click("Salva modifiche");
  expect(host.textContent).toContain("Un pensiero per noi");
  expect(host.textContent).not.toContain("Intestatario di esempio");
});

it("non mostra la dedica dopo un salvataggio fallito o una rilettura fallita", async () => {
  show([marco]);
  choose(0);
  request.mockResolvedValueOnce({ok:false,status:409,json:async()=>({error:"Conflitto"})});
  await click("Invia risposta");
  expect(host.textContent).not.toContain("Un pensiero per noi");
  request.mockResolvedValueOnce({ok:true}).mockResolvedValueOnce({ok:false,status:503});
  await click("Invia risposta");
  expect(host.textContent).not.toContain("Un pensiero per noi");
});

it.each([true, false])("gestisce la copia dell'IBAN sul browser (successo: %s)", async success => {
  const writeText = vi.fn();
  if (success) writeText.mockResolvedValue(undefined);
  else writeText.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
  vi.stubGlobal("navigator", { clipboard:{writeText}, userAgent:"", platform:"" });
  show([{...marco,status:"Accepted",open:false}], "Marco", demoGift);
  await click("Coordinate per il bonifico");
  expect(host.textContent).toContain(demoGift.iban.match(/.{1,4}/g)?.join(" "));
  await click("Copia IBAN");
  expect(writeText).toHaveBeenCalledWith(demoGift.iban);
  expect(host.textContent?.includes("IBAN copiato")).toBe(success);
  expect(host.textContent?.includes("manualmente")).toBe(!success);
  await click("Nascondi coordinate");
  expect(host.textContent).not.toContain("Intestatario di esempio");
});

it.each(["Accepted","Declined"] as const)("conferma individuale %s, nome composto e focus",async status=>{
  show([marco],"Marco Antonio");
  choose(status==="Accepted"?0:1);
  saved({...marco,status,revision:1});
  await click("Invia risposta");
  expect(!!host.querySelector("summary")).toBe(status==="Accepted");
  expect(document.activeElement).toBe(title());
  expect(title().textContent).toBe(status==="Accepted"?"Grazie, Marco Antonio!":"Grazie, Marco Antonio, per averci avvisato.");
  expect(host.querySelector("fieldset")).toBeNull();
});

it("ringraziamento senza nome",async()=>{
  show([marco],"");
  choose(0);
  saved({...marco,status:"Accepted",revision:1});
  await click("Invia risposta");
  expect(title().textContent).toBe("Grazie di cuore!");
});

it.each(["No Response","Declined"] as const)("delega parziale, Marco %s",async status=>{
  const actor={...marco,status};
  show([actor,giulia]);
  choose(status==="Declined"?0:2);
  saved(actor,{...giulia,status:"Accepted",revision:1,note:"privata"});
  await click("Invia risposta");
  expect(payload()).toEqual([{id:"g",status:"Accepted",revision:0}]);
  expect(host.textContent).toContain("risposta per Giulia.");
  expect(host.textContent).not.toContain("privata");
  expect(host.textContent?.includes("La tua risposta è ancora in attesa")).toBe(status==="No Response");
  expect(!!host.querySelector("fieldset")).toBe(status==="No Response");
});

it("invio misto",async()=>{
  show([marco,giulia]);
  choose(0); choose(3);
  saved({...marco,status:"Accepted",revision:1},{...giulia,status:"Declined",revision:1});
  await click("Invia 2 risposte");
  expect(host.textContent).toContain("Abbiamo ricevuto le risposte.");
  expect(host.textContent).toMatch(/Presenza confermata.*Assente/);
});

it("riapertura, annullamento e modifica con revisione",async()=>{
  show([{...marco,status:"Accepted",note:"Noci",revision:2}]);
  expect(document.activeElement).not.toBe(title());
  expect(host.querySelector("summary")).not.toBeNull();
  expect(host.textContent).not.toContain("Grazie");
  await click("Modifica risposta");
  expect(host.querySelector("textarea")?.value).toBe("Noci");
  choose(1);
  await click("Annulla modifica");
  expect(host.textContent).toContain("Presenza confermata");
  await click("Modifica risposta");
  choose(1);
  saved({...marco,status:"Declined",revision:3});
  await click("Salva modifiche");
  expect(payload()[0].revision).toBe(2);
  expect(title().textContent).toBe("Risposta aggiornata");
  expect(host.querySelector("summary")).toBeNull();
  expect(host.textContent).toContain("non potrai esserci");
});

it.each([409,503])("errore %i o risposta autonoma di Giulia, scelta conservata",async status=>{
  show([marco,giulia]);
  choose(3);
  request.mockResolvedValueOnce({ok:false,status,json:async()=>({error:"Ricarica la pagina"})});
  await click("Invia risposta");
  expect(host.querySelector('[role="alert"]')?.textContent).toContain("Ricarica");
  expect(host.querySelectorAll("input")[3].checked).toBe(true);
  expect(host.querySelector("summary")).toBeNull();
  expect(host.textContent).not.toContain("Grazie");
});

it("evita il doppio invio e verifica lo stato dopo POST",async()=>{
  show([marco]);
  choose(0);
  let resolve!:()=>void;
  request.mockReturnValueOnce(new Promise(done=>{resolve=()=>done({ok:true})})).mockResolvedValueOnce({ok:false});
  await click("Invia risposta");
  await click("Salvataggio in corso…");
  expect(request).toHaveBeenCalledTimes(1);
  await act(async()=>resolve());
  expect(host.textContent).toContain("ricaricando");
  expect(host.querySelector("input")?.checked).toBe(true);
});

it.each([
  ["30 aprile",true,true],["1 maggio",false,true],["2 maggio",false,true],["3 maggio",false,false]
] as const)("rispetta i permessi del server al %s",(_,first,edit)=>{
  show([{...marco,open:first},{...giulia,status:"Accepted",open:edit}]);
  expect(!!host.querySelector("fieldset")).toBe(first);
  expect(host.textContent?.includes("Modifica risposta")).toBe(edit);
  expect(host.textContent).not.toMatch(/Modifiche fino|prima risposta|ora italiana|2 maggio/i);
  expect(host.textContent?.includes("Ti chiediamo gentilmente di rispondere entro il 30 aprile 2027.")).toBe(first);
  expect(host.textContent?.includes("Il termine per rispondere è trascorso. Per qualsiasi necessità, contattaci.")).toBe(!first);
  expect(host.textContent).toContain("Presente");
});

it("conserva una bozza aperta non modificata durante la delega",async()=>{
  const actor:Person={...marco,status:"Accepted",note:"Noci"};
  show([actor,giulia]);
  await click("Modifica risposta");
  choose(3);
  saved(actor,{...giulia,status:"Declined",revision:1});
  await click("Invia risposta");
  expect(payload()).toEqual([{id:"g",status:"Declined",revision:0}]);
  expect(host.querySelector("textarea")?.value).toBe("Noci");
});

it("mantiene il nome composto del familiare e omette il suffisso demo",async()=>{
  const guest={...giulia,name:"Giulia Maria Bianchi"};
  show([marco,guest],"Marco (Demo)");
  choose(2);
  saved(marco,{...guest,status:"Accepted",revision:1});
  await click("Invia risposta");
  expect(title().textContent).toBe("Grazie, Marco!");
  expect(host.textContent).toContain("per Giulia Maria Bianchi.");
});

it.each(["Broccoli", "   ", "<b>Nota</b>\n"+"a".repeat(400)])("riepilogo a termine scaduto",note=>{
  show([{...marco,status:"Accepted",open:false,note}]);
  expect(host.querySelectorAll("summary")).toHaveLength(1);
  expect(host.textContent?.includes("Esigenze alimentari")).toBe(!!note.trim());
  expect(host.textContent).toContain(note.trim());
  expect(host.querySelector("b,button")).toBeNull();
  expect(host.querySelector("a[target]")?.getAttribute("referrerpolicy")).toBe("no-referrer");
});
it("non abilita il calendario del referente per la risposta di un altro",()=>{
  show([marco,{...giulia,status:"Accepted",note:"privata"}]);
  expect(host.querySelector("summary")).toBeNull();
  expect(host.textContent).not.toContain("privata");
});

it("mostra la nota riletta solo dopo il salvataggio",async()=>{
  show([marco]);
  choose(0);
  saved({...marco,status:"Accepted",revision:1,note:"Broccoli"});
  await click("Invia risposta");
  expect(host.querySelector("li p")?.textContent).toBe("Esigenze alimentariBroccoli");
  expect(host.querySelectorAll('a[href="/matrimonio.ics"]')).toHaveLength(1);
});

it.each([
  ["iPhone", 5, true],
  ["iPad", 5, true],
  ["Macintosh", 5, true],
  ["Android", 5, false],
] as const)("un solo percorso mobile su %s", (userAgent,maxTouchPoints,apple)=>{
  vi.stubGlobal("navigator",{userAgent,maxTouchPoints});
  show([{...marco,status:"Accepted"}]);
  const links=host.querySelectorAll("a");
  expect(links).toHaveLength(1);
  expect(links[0].textContent).toBe("Aggiungi al calendario");
  if (apple) expect(links[0].pathname).toBe("/matrimonio.ics");
  else expect(links[0].hostname).toBe("calendar.google.com");
  expect(links[0].rel).toContain("noreferrer");
});

it("dopo il salvataggio un resize non riporta al titolo",async()=>{
  const viewport=new EventTarget();
  vi.stubGlobal("visualViewport",viewport);
  vi.stubGlobal("requestAnimationFrame",(fn:FrameRequestCallback)=>{fn(0);return 1;});
  vi.stubGlobal("cancelAnimationFrame",vi.fn());
  show([marco]);
  const reveal=vi.fn();
  title().scrollIntoView=reveal;
  choose(0);
  saved({...marco,status:"Accepted",revision:1});
  await click("Invia risposta");
  expect(document.activeElement).toBe(title());
  viewport.dispatchEvent(new Event("resize"));
  viewport.dispatchEvent(new Event("resize"));
  expect(reveal).toHaveBeenCalledTimes(1);
});
