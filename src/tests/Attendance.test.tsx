import {act} from "react-dom/test-utils";
import {createRoot,Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import Attendance from "../app/Attendance";
import {Person} from "../util/invitation";

const marco:Person={id:"m",name:"Marco Rossi",self:true,status:"No Response",open:true,revision:0,note:null};
const giulia:Person={...marco,id:"g",name:"Giulia Bianchi",self:false};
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

function show(people:Person[],firstName="Marco"){
  act(()=>root.render(<Attendance initial={people} firstName={firstName}/>));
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

it.each(["Accepted","Declined"] as const)("conferma individuale %s, nome composto e focus",async status=>{
  show([marco],"Marco Antonio");
  choose(status==="Accepted"?0:1);
  saved({...marco,status,revision:1});
  await click("Invia risposta");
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
  expect(host.textContent).toMatch(/Presente.*Assente/);
});

it("riapertura, annullamento e modifica con revisione",async()=>{
  show([{...marco,status:"Accepted",note:"Noci",revision:2}]);
  expect(document.activeElement).not.toBe(title());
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
  expect(host.textContent).toContain("non potrai esserci");
});

it.each([409,503])("errore %i o risposta autonoma di Giulia, scelta conservata",async status=>{
  show([marco,giulia]);
  choose(3);
  request.mockResolvedValueOnce({ok:false,status,json:async()=>({error:"Ricarica la pagina"})});
  await click("Invia risposta");
  expect(host.querySelector('[role="alert"]')?.textContent).toContain("Ricarica");
  expect(host.querySelectorAll("input")[3].checked).toBe(true);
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
