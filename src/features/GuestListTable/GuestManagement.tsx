"use client";

import {Button,Checkbox,Group,Paper,Select,Stack,TextInput,Title,FileInput} from "@mantine/core";
import {useEffect,useState} from "react";
import Papa from "papaparse";
import {columns,Entry,Guest,preview,valid} from "@spiel-wedding/util/weddingGuests";

const empty:Entry={firstName:"",lastName:"",greeting:"",group:"",delegate:false};
const labels:Record<string,string>={"No Response":"In attesa",Accepted:"Presente",Declined:"Assente"};
const options=Object.entries(labels).map(([value,label])=>({value,label}));
const endpoint="/api/admin/guests";

export default function GuestManagement(){
 const [people,setPeople]=useState<Guest[]>([]);
 const [links,setLinks]=useState<Record<string,string>>({});
 const [draft,setDraft]=useState(empty);
 const [editing,setEditing]=useState<Guest>();
 const [resolve,setResolve]=useState<string|null>(null);
 const [rows,setRows]=useState<ReturnType<typeof preview>>([]);
 const [message,setMessage]=useState("");
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);
 const [query,search]=useState("");
 const [status,filter]=useState<string|null>(null);
 const [family,choose]=useState<string|null>(null);
 const [delegates,only]=useState(false);
 async function load(){
   const res=await fetch(endpoint,{cache:"no-store"});
   if(!res.ok) throw Error("Sessione scaduta. Riapri Admin.");
   const data=await res.json();
   setPeople(data.guests);setReady(true);
   setLinks(Object.fromEntries(data.links.map((x:{guest_id:string;token:string})=>[x.guest_id,location.origin+"/invite/"+x.token])));
   if(data.archiveUnavailable) setMessage("Archivio non disponibile. Ricarica prima di generare link.");
 }
 useEffect(()=>{void load().catch(e=>setMessage(e.message))},[]);
 function reset(){setEditing(undefined);setDraft(empty);setResolve(null)}
 async function save(body:unknown){
  setBusy(true);
  try{
   const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   const data=await res.json();
   if(!res.ok) throw Error(data.error);
   reset();setRows([]);setMessage("Salvataggio completato.");await load();
  }catch(e){setMessage(e instanceof Error?e.message:"Ricarica la pagina.")}
  finally{setBusy(false)}
 }
 const active=people.filter(p=>p.is_active);
 const visible=people.filter(p=>(p.firstName+" "+p.lastName+" "+p.group).toLowerCase().includes(query.toLowerCase())&&(!family||p.group===family)&&(!status||status===p.status)&&(!delegates||p.delegate));
 function download(){
  const data=visible.map(p=>[p.firstName,p.lastName,p.greeting,p.group,p.delegate?"Sì":"No",p.is_active?labels[p.status]:"Disattivato",p.notes,p.is_active?links[p.guest_id]??"":""]);
  const csv=Papa.unparse({fields:[...columns,"Stato","Esigenze","Link"],data},{delimiter:";",escapeFormulae:true});
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));a.download="invitati.csv";a.click();URL.revokeObjectURL(a.href);
 }
 return <Stack py="xl" style={{overflowWrap:"anywhere"}}>
 <Title order={1}>Gestione invitati</Title>
 <Group><strong>{active.length} invitati</strong>{options.map(o=><span key={o.value}>{o.label} · {active.filter(g=>g.status===o.value).length}</span>)}<span>Da verificare · {active.filter(g=>g.review).length}</span></Group>
 <Paper withBorder p="md" id="anagrafica" style={{scrollMarginTop:"7rem"}}><Stack>
 <Title order={2}>{editing?"Modifica invitato":"Aggiungi invitato"}</Title>
 <Group grow>{(["firstName","lastName","greeting","group"] as const).map((k,i)=><TextInput key={k} label={columns[i]} required={i<3} value={draft[k]} onChange={e=>setDraft({...draft,[k]:e.currentTarget.value})}/>)}</Group>
 <Checkbox label="Referente gruppo" checked={draft.delegate} onChange={e=>setDraft({...draft,delegate:e.currentTarget.checked})}/>
 {editing?.review&&<><p>{editing.history}</p><Select label="Risolvi storico dopo verifica" data={options} value={resolve} onChange={setResolve}/></>}
 <Group><Button disabled={!valid(draft)||busy} onClick={()=>save(editing?{edit:{...draft,guestId:editing.guest_id,resolve,revision:editing.revision}}:{rows:[draft]})}>{editing?"Salva":"Aggiungi e genera link"}</Button>{editing&&<Button variant="light" onClick={reset}>Annulla</Button>}</Group>
 </Stack></Paper>
 <FileInput disabled={!ready||busy} label="Anteprima CSV UTF-8" description={columns.join(" · ")} accept=".csv" onChange={async file=>{
  setRows([]);setMessage("");if(!file)return;
  try{setRows(preview(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()),people))}catch(e){setMessage(e instanceof Error?e.message:"CSV non valido")}
 }}/>
 {rows.length>0&&<><div style={{maxHeight:280,overflow:"auto"}}>{rows.map(({row,error,line})=><p key={line}>{line} · {row.greeting} {row.firstName} {row.lastName} · {row.group} · Referente {row.delegate?"Sì":"No"} <strong>{error}</strong></p>)}</div>
 <Button disabled={busy||rows.some(r=>r.error)} onClick={()=>save({rows:rows.map(r=>r.row)})}>Conferma importazione ({rows.length})</Button></>}
 <div role="status">{message}</div>
 <Group grow><TextInput label="Cerca" value={query} onChange={e=>search(e.currentTarget.value)}/><Select clearable label="Gruppo" data={Array.from(new Set(people.map(g=>g.group).filter(Boolean)))} value={family} onChange={choose}/><Select clearable label="Stato" data={options} value={status} onChange={filter}/></Group>
 <Group><Checkbox label="Solo referenti" checked={delegates} onChange={e=>only(e.currentTarget.checked)}/><Button variant="light" onClick={download}>Esporta selezione CSV</Button></Group>
 {visible.map(g=>{
 const url=g.is_active&&links[g.guest_id];
 return <Paper key={g.guest_id} withBorder p="md"><Stack gap="xs">
 <Group><strong>{g.greeting||"Ciao"} {g.firstName} {g.lastName}</strong>{!g.greeting&&"Saluto mancante"} · {g.group||"Senza gruppo"} {g.delegate&&"· Referente"} · {g.is_active?labels[g.status]:"Disattivato"} {g.review&&"· Da verificare"}</Group>
 {g.notes&&<span>Esigenze · {g.notes}</span>}
 {url&&<Group><TextInput aria-label={"Link "+g.firstName+" "+g.lastName} style={{flex:"1 1 14rem",minWidth:0}} readOnly value={url} onClick={e=>e.currentTarget.select()}/><Button component="a" href={url} target="_blank" rel="noreferrer">Apri</Button><Button onClick={async()=>{try{await navigator.clipboard.writeText(url);setMessage("Link copiato")}catch{alert("Seleziona il link per copiarlo")}}}>Copia link</Button></Group>}
 <Group><Button variant="light" onClick={()=>{setEditing(g);setDraft({firstName:g.firstName,lastName:g.lastName,group:g.group,greeting:g.greeting,delegate:g.delegate});setResolve(null);document.getElementById("anagrafica")?.scrollIntoView({block:"center"})}}>Modifica</Button>
 {g.is_active&&<><Button variant="subtle" disabled={busy} onClick={()=>{if(confirm("Generare un nuovo link? Il precedente sarà revocato."))void save({guestId:g.guest_id})}}>{url?"Rigenera link":"Genera link"}</Button>
 <Button color="red" variant="subtle" disabled={busy} onClick={()=>{if(confirm("Disattivare e revocare il link?"))void save({deactivateGuestId:g.guest_id})}}>Disattiva</Button></>}</Group>
 </Stack></Paper>})}
 </Stack>
}
