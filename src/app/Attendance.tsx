"use client";

import {useEffect, useRef, useState} from "react";
import {Person} from "@spiel-wedding/util/invitation";
import {weddingContent} from "@spiel-wedding/config/wedding-content";
import classes from "./home.module.css";

type Change = Pick<Person,"status" | "revision"> & {note?:string};
type Receipt = {title:string; text:string};

const statusLabel = {Accepted:"Presente", Declined:"Assente", "No Response":"In attesa"};
const pending = (p:Person) => p.status === "No Response";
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

export default function Attendance({initial, firstName}:{initial:Person[]; firstName:string}) {
  const [people,setPeople] = useState(initial);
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
    const reveal = () => {
      if (document.activeElement===title) title.scrollIntoView({block:"start",behavior:"instant"});
    };
    const frame = requestAnimationFrame(reveal);
    window.visualViewport?.addEventListener("resize",reveal);
    return ()=>{
      cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener("resize",reveal);
    };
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
      const url="/api/rsvp/"+location.pathname.split("/")[2];
      const rows=changed.map(({id})=>{
        const {status,note,revision}=changes[id];
        return {id,revision,status,note:status==="Accepted"?note:undefined};
      });
      const result=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(rows)});
      if (!result.ok) {
        setError((await result.json()).error || "Risposta non salvata. Riprova.");
        return;
      }
      const updated=await fetch(url,{cache:"no-store"});
      if (!updated.ok) throw Error();
      const saved:Person[]=(await updated.json()).people;
      if (!rows.every(row=>saved.some(p=>p.id===row.id && p.status===row.status && p.revision===row.revision+1))) {
        setError("Risposta cambiata. Ricarica la pagina per verificare lo stato attuale.");
        return;
      }
      setPeople(saved);
      setChanges(old=>{
        const copy={...old};
        for (const {id} of rows) delete copy[id];
        return copy;
      });
      setReceipt(confirmation(firstName,changed,saved));
    } catch {
      setError("Verifica il salvataggio ricaricando la pagina.");
    } finally {
      setBusy(false);
    }
  }

  const single = people.length===1;
  const firstOpen = people.some(p=>p.open && pending(p));
  const submitLabel = (changed.length ? changed : forms).some(p=>!pending(p)) ? "Salva modifiche"
    : changed.length>1 ? "Invia "+changed.length+" risposte" : "Invia risposta";

  return <div className={classes.answers}>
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
          : <div><span>{displayName(p.name)}{p.self?" · tu":""}</span><strong>{statusLabel[p.status]}</strong></div>}
        {receipt && pending(p) && p.self && <p>La tua risposta è ancora in attesa</p>}
        {p.self && p.status==="Accepted" && p.note && <p>{p.note}</p>}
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
}
