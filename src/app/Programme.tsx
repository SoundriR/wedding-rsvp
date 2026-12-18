"use client";
import Image from "next/image";
import original from "../../public/assets/tenuta-la-quassa.png";
import {useState} from "react";
import {weddingContent} from "@spiel-wedding/config/wedding-content";
import c from "./home.module.css";

const moments=weddingContent.home.agenda;
export default function Programme(){
 const [fallback,setFallback]=useState(false);
 const [active,select]=useState(0);
 const [time,title,place]=moments[active];
 return <>
 <section id="tenuta" className={c.location}>
 <p className={c.eyebrow}>Ispra · Lago Maggiore</p>
 <h2>Tenuta La Quassa</h2>
 <p>Via Cadorna 327, 21027 Ispra (VA)</p>
 <a className={c.button} href="https://www.google.com/maps/dir/?api=1&destination=Tenuta+La+Quassa+Via+Cadorna+327+Ispra+VA+Italia" target="_blank" rel="noreferrer">Ottieni indicazioni ↗</a>
 </section>
 <section className={c.details} id="giornata">
 <h2 className={c.sectionHeading}>La giornata</h2>
 <div className={c.schedule}>
 <div><div className={c.watercolor}>
 <Image src={fallback?original:"/assets/tenuta-la-quassa.png"} unoptimized={fallback} onError={()=>setFallback(true)} width={1200} height={1200} sizes="(max-width: 760px) 95vw, 600px" alt="Acquerello della tenuta con il parco, la grande quercia, il pozzo e le sale"/>
 {moments.map(([,name,,x,y],i)=><button type="button" className={c.pin} aria-label={(i+1)+" · "+name} key={name} style={{left:x+"%",top:y+"%"}} aria-pressed={i===active} onClick={()=>select(i)}>{i+1}</button>)}
 </div>
 <p className={c.caption} aria-live="polite">{time} · {title} — {place}</p>
 <small>Posizioni indicative. Seleziona un numero o un momento della giornata.</small></div>
 <ol>{moments.map(([hour,name,room],i)=><li key={name}><button type="button" onClick={()=>select(i)} aria-pressed={active===i}><span>{i+1}</span><div>{hour}<strong>{name}</strong>{room}</div></button></li>)}</ol>
 </div></section></>
}
