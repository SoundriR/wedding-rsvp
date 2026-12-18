"use client";
import {useState} from "react";
import {Person} from "@spiel-wedding/util/invitation";
import {weddingContent} from "@spiel-wedding/config/wedding-content";
import classes from "./home.module.css";

type Change={status:Person["status"];note?:string};
export default function Attendance({initial}:{initial:Person[]}){
 const [people,setPeople]=useState(initial);
 const [changes,setChanges]=useState<Record<string,Change>>({});
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const changed=people.filter(p=>changes[p.id]&&(changes[p.id].status!==p.status||changes[p.id].note!==undefined));
 function change(p:Person,data:Partial<Change>){
  setMessage("");
  setChanges(old=>({...old,[p.id]:{...(old[p.id]??{status:p.status}),...data}}));
 }
 async function save(){
  if (!changed.length || busy) return;
  setBusy(true);setMessage("");
  try{
   const url="/api/rsvp/"+location.pathname.split("/")[2];
   const rows=changed.map(({id,revision})=>{
    const {status,note}=changes[id];
    return {id,revision,status,note:status==="Accepted"?note:undefined};
   });
   const result=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(rows)});
   if(!result.ok){setMessage((await result.json()).error);return}
   const updated=await fetch(url,{cache:"no-store"});
   if(!updated.ok)throw Error();
   setPeople((await updated.json()).people);setChanges({});
   setMessage("Grazie! Risposta salvata per "+changed.map(p=>p.name).join(", ")+".");
  }catch{setMessage("Verifica il salvataggio ricaricando la pagina.")}
  finally{setBusy(false)}
 }
 return <div className={classes.answers}>
 {people.some(p=>p.open)&&<p>Prima risposta entro il {weddingContent.rsvp.deadlineLabel}. Modifiche fino al {weddingContent.rsvp.editLabel} incluso, ora italiana.</p>}
 {people.length>1&&<p>Puoi rispondere anche per una sola persona. Le altre risposte resteranno invariate.</p>}
 {people.map(p=>{
 const selected=changes[p.id]?.status??p.status;
 return <fieldset key={p.id} disabled={busy}>
 <legend>{p.name}{p.self?" · tu":""}</legend>
 <span>{p.status==="Accepted"?"Presente":p.status==="Declined"?"Assente":"In attesa"}{!p.open&&" · Termine trascorso"}</span>
 {p.open?<><div>{(["Accepted","Declined"] as const).map(s=><label key={s}><input type="radio" name={p.id} checked={selected===s} onChange={()=>change(p,{status:s})}/> {s==="Accepted"?"Sì, presente":"No, assente"}</label>)}</div>
 {selected==="Accepted"&&<label>Esigenze alimentari (facoltative)
 <textarea maxLength={2000} value={changes[p.id]?.note??p.note??""} onChange={e=>change(p,{note:e.target.value})}/></label>}
 {changes[p.id]&&<button type="button" onClick={()=>setChanges(old=>{const copy={...old};delete copy[p.id];return copy})}>Annulla modifica</button>}</>:p.status==="Accepted"&&p.note&&<p>{p.note}</p>}
 </fieldset>})}
 {people.some(p=>p.open)&&<button type="button" className={classes.button} disabled={busy||!changed.length} onClick={save}>{busy?"Salvataggio…":"Conferma risposte ("+changed.length+")"}</button>}
 <p role="status">{message}</p></div>
}
