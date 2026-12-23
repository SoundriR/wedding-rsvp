"use client";

import {useEffect, useRef, useState} from "react";
import {isPersonallyConfirmed, type Invitation, type Person, type WeddingGift} from "@spiel-wedding/util/invitation";
import {weddingContent} from "@spiel-wedding/config/wedding-content";
import {googleCalendar} from "../util/calendar";
import classes from "./home.module.css";
import WeddingGiftSection from "../features/WeddingGiftSection";

type Change = Pick<Person,"status" | "revision"> & {note?:string};
type Receipt = {title:string; text:string};

const statusLabel = {Accepted:"Presente", Declined:"Assente", "No Response":"In attesa"};
const pending = (p:Person) => p.status === "No Response";

function calendarPlatform() {
  const {userAgent, maxTouchPoints, platform} = navigator;
  if (/Android/i.test(userAgent)) return "google";
  if (/iPhone|iPad|iPod/i.test(userAgent) ||
      (maxTouchPoints > 1 && (/Macintosh/i.test(userAgent) || platform === "MacIntel"))) return "ics";
  return null;
}

function CalendarAction() {
  const [host,setHost] = useState<string>();
  const [mobile,setMobile] = useState<ReturnType<typeof calendarPlatform>>(null);
  useEffect(()=>{
    setHost(window.location.host);
    setMobile(calendarPlatform());
  },[]);
  const google = <a href={googleCalendar(host)} target="_blank" rel="noopener noreferrer"
    referrerPolicy="no-referrer">Google Calendar</a>;
  const apple = <a href="/matrimonio.ics">Apple / altro calendario (.ics)</a>;
  function activate(event: React.MouseEvent) {
    const target = calendarPlatform();
    if (target===mobile) return; // Native link or desktop disclosure.
    event.preventDefault();
    setMobile(target);
    if (target==="ics") window.location.assign("/matrimonio.ics");
    if (target==="google") window.open(googleCalendar(window.location.host), "_blank", "noopener,noreferrer");
  }
  if (mobile) return <section className={classes.calendar}>
    <a className={classes.calendarPrimary}
      href={mobile==="google"?googleCalendar(host):"/matrimonio.ics"}
      target={mobile==="google"?"_blank":"_self"} rel="noopener noreferrer" referrerPolicy="no-referrer"
      onClick={activate}>Aggiungi al calendario</a>
  </section>;
  return <details className={classes.calendar}>
    <summary onClick={activate}>Aggiungi al calendario</summary>
    {apple}
    {google}
  </details>;
}
const displayName = (name:string) => name.replace(/\s*(?:[-·–—]\s*)?\(?\bdemo\b(?:\s*\d+)?\)?$/i,"").trim();

function confirmation(firstName:string, submitted:Person[], people:Person[]):Receipt {
  const name = displayName(firstName || "");
  const thanks = name ? "Grazie, "+name+"!" : "Grazie di cuore!";
  const updated = submitted.some(p=>!pending(p));
  const title = updated ? "Risposta aggiornata" : thanks;
  if (submitted.length > 1) return {title, text:"Abbiamo ricevuto le risposte."};
  const person = people.find(p=>p.id===submitted[0].id)!;
  if (!person.self) {
    // Delegates receive a single display name. Keep longer names intact.
    const guest = displayName(person.name).replace(/^(\S+)\s+\S+$/, "$1");
    return {title, text:"Abbiamo ricevuto la risposta per "+guest+"."};
  }
  return person.status==="Accepted"
    ? {title, text:"Che bello sapere che ci sarai. Ci vediamo il 2 giugno alla Tenuta La Quassa!"}
    : {title:updated || !name ? title : "Grazie, "+name+", per averci avvisato.",
       text:"Ci mancherai. Ti mandiamo un abbraccio!"};
}

export default function Attendance({initial, firstName, credential, initialGift}:{
  initial:Person[]; firstName:string; credential?:string; initialGift?:WeddingGift;
}) {
  const [people,setPeople] = useState(initial);
  const [weddingGift,setWeddingGift] = useState(initialGift);
  const [changes,setChanges] = useState<Record<string,Change>>({});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [receipt,setReceipt] = useState<Receipt|null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasSummary = people.some(p=>!pending(p) || !p.open);
  const forms = people.filter(p=>p.open && (pending(p) || changes[p.id]));
  const changed = forms.filter(p=>{
    const draft = changes[p.id];
    return draft && (draft.status!==p.status ||
      (draft.status==="Accepted" && draft.note!==undefined && draft.note!==(p.note??"")));
  });

  useEffect(()=>{
    if (!receipt) return;
    const title = heading.current!;
    title.focus({preventScroll:true});
    // Safari also resizes the visual viewport while the user scrolls.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement===title) title.scrollIntoView({block:"start",behavior:"instant"});
    });
    return ()=>cancelAnimationFrame(frame);
  },[receipt]);

  function change(p:Person,data:Partial<Change>){
    setError("");
    setReceipt(null);
    setChanges(old=>({...old,[p.id]:{...(old[p.id]??{status:p.status,revision:p.revision}),...data}}));
  }

  function cancel(id:string){
    setError("");
    setChanges(old=>{
      const copy={...old};
      delete copy[id];
      return copy;
    });
  }

  async function save(){
    if (!changed.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const url=credential ? "/api/rsvp/access" : "/api/rsvp/"+location.pathname.split("/")[2];
      const auth:Record<string,string>=credential ? {Authorization:"Bearer "+credential} : {};
      const rows=changed.map(({id})=>{
        const {status,note,revision}=changes[id];
        return {id,revision,status,note:status==="Accepted"?note:undefined};
      });
      const result=await fetch(url,{method:"POST",headers:{...auth,"Content-Type":"application/json"},body:JSON.stringify(rows)});
      if (!result.ok) {
        if (result.status === 404) setWeddingGift(undefined);
        setError((await result.json()).error || "Risposta non salvata. Riprova.");
        return;
      }
      const updated=await fetch(url,{cache:"no-store",headers:auth});
      if (!updated.ok) throw Error();
      const {people:saved,weddingGift:savedGift}:Invitation=await updated.json();
      if (!rows.every(row=>saved.some(p=>p.id===row.id && p.status===row.status && p.revision===row.revision+1))) {
        setWeddingGift(undefined);
        setError("Risposta cambiata. Ricarica la pagina per verificare lo stato attuale.");
        return;
      }
      setPeople(saved);
      setWeddingGift(savedGift);
      setChanges(old=>{
        const copy={...old};
        for (const {id} of rows) delete copy[id];
        return copy;
      });
      setReceipt(confirmation(firstName,changed,saved));
    } catch {
      setWeddingGift(undefined);
      setError("Verifica il salvataggio ricaricando la pagina.");
    } finally {
      setBusy(false);
    }
  }

  const single = people.length===1;
  const firstOpen = people.some(p=>p.open && pending(p));
  const submitLabel = (changed.length ? changed : forms).some(p=>!pending(p)) ? "Salva modifiche"
    : changed.length>1 ? "Invia "+changed.length+" risposte" : "Invia risposta";

  const answers = <div className={classes.answers}>
    <h2 ref={heading} id="risposta" tabIndex={-1}>
      {receipt?.title ?? (hasSummary ? single?"La tua risposta":"Le vostre risposte" : weddingContent.home.rsvp.title)}
    </h2>
    {receipt && <>
      <p>{receipt.text}</p>
      <p className={classes.signature}>{weddingContent.couple.fullName}</p>
    </>}
    {hasSummary && <ul className={classes.summary}>
      {people.map(p=><li key={p.id}>
        {single ? <strong>{pending(p)?"In attesa":p.status==="Accepted"?"Presenza confermata":"Hai comunicato che non potrai esserci"}</strong>
          : <div><span>{displayName(p.name)}{p.self?" · tu":""}</span><strong>{p.self && p.status==="Accepted"?"Presenza confermata":statusLabel[p.status]}</strong></div>}
        {receipt && pending(p) && p.self && <p>La tua risposta è ancora in attesa</p>}
        {isPersonallyConfirmed(p) && <>
          {p.note?.trim() && <p><small>Esigenze alimentari</small>{p.note.trim()}</p>}
          <CalendarAction/>
        </>}
        {!p.open && pending(p) && <small>Il termine per rispondere è trascorso. Per qualsiasi necessità, contattaci.</small>}
        {p.open && !pending(p) && !changes[p.id] &&
          <button type="button" disabled={busy} aria-label={single?undefined:"Modifica risposta per "+p.name}
            onClick={()=>change(p,{})}>Modifica risposta</button>}
      </li>)}
    </ul>}
    {firstOpen && <small>Ti chiediamo gentilmente di rispondere entro il {weddingContent.rsvp.deadlineLabel}.</small>}
    {forms.length>1 && <p>Puoi rispondere anche per una sola persona. Le altre risposte resteranno invariate.</p>}
    {forms.map(p=>{
      const selected=changes[p.id]?.status??p.status;
      return <fieldset key={p.id} disabled={busy}>
        <legend>{!pending(p) && "Bozza · "}{p.name}{p.self?" · tu":""}</legend>
        {(["Accepted","Declined"] as const).map(s=><label key={s}>
          <input type="radio" name={p.id} checked={selected===s} onChange={()=>change(p,{status:s})}/>
          {s==="Accepted"?" Sì, presente":" No, assente"}
        </label>)}
        {selected==="Accepted" && <label>Esigenze alimentari (facoltative)
          <textarea maxLength={2000} value={changes[p.id]?.note??(p.self?p.note:null)??""}
            onChange={e=>change(p,{note:e.target.value})}/>
        </label>}
        {changes[p.id] && <button type="button" onClick={()=>cancel(p.id)}>Annulla modifica</button>}
      </fieldset>;
    })}
    {forms.length>0 && <button type="button" className={classes.button} disabled={busy||!changed.length}
      onClick={save}>{busy?"Salvataggio in corso…":submitLabel}</button>}
    {error && <p role="alert">{error}</p>}
  </div>;

  return <>
    <section className={classes.rsvp} id="rsvp">{answers}</section>
    {weddingGift && people.some(isPersonallyConfirmed) && <WeddingGiftSection gift={weddingGift}/>}
  </>;
}
