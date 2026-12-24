"use client";
import Image from "next/image";
import original from "../../public/assets/tenuta-la-quassa.png";
import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {weddingContent} from "@spiel-wedding/config/wedding-content";
import c from "./home.module.css";

const moments=weddingContent.home.agenda;
const stacked = "(max-width: 899px)";
type Detail = "timed" | "keyboard" | null;

// Measure the actual artwork and all tap targets, including after font resizing.
function positionLabel(map: HTMLElement, label: HTMLElement) {
  const image = map.querySelector("img")!.getBoundingClientRect();
  const buttons = Array.from(map.querySelectorAll("button"));
  const target = buttons.find(button => button.getAttribute("aria-pressed") === "true")!.getBoundingClientRect();
  const boxes = buttons.map(button => button.getBoundingClientRect());
  const {width, height} = label.getBoundingClientRect();
  const gap = 4;
  const preferred = target.left + target.width / 2 - width / 2;
  const clamp = (x: number) => Math.max(image.left, Math.min(x, image.right - width));
  const starts = [preferred, ...boxes.flatMap(b => [b.left - width - gap, b.right + gap])]
    .map(clamp).sort((a,b) => Math.abs(a-preferred) - Math.abs(b-preferred));
  const above = target.top - height - gap;
  const below = target.bottom + gap;
  for (const top of [above, below]) {
    if (top < image.top || top + height > image.bottom) continue;
    for (const left of starts) {
      if (left > target.right + 16 || left + width < target.left - 16) continue;
      if (boxes.some(b => left < b.right && left+width > b.left && top < b.bottom && top+height > b.top)) continue;
      Object.assign(label.style, {position:"absolute", left:left-image.left+"px", top:top-image.top+"px"});
      return;
    }
  }
  label.style.position = "static";
}

export default function Programme({children}:{children?:React.ReactNode}){
 const [fallback,setFallback]=useState(false);
 const [active,select]=useState(0);
 const [expanded, setExpanded] = useState(false);
 const [detail, setDetail] = useState<Detail>(null);
 const [paused, setPaused] = useState(false);
 const map = useRef<HTMLDivElement>(null);
 const label = useRef<HTMLDivElement>(null);

 useEffect(() => {
   const query = matchMedia(stacked);
   const close = () => setDetail(null);
   const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
   query.addEventListener("change", close);
   document.addEventListener("keydown", escape);
   return () => {
     query.removeEventListener("change", close);
     document.removeEventListener("keydown", escape);
   };
 }, []);

 useEffect(() => {
   if (detail !== "timed" || paused) return;
   const timer = window.setTimeout(() => setDetail(null), 8000);
   return () => window.clearTimeout(timer);
 }, [detail, active, paused]);

 useLayoutEffect(() => {
   if (!detail || !map.current || !label.current) return;
   const container = map.current, card = label.current;
   const place = () => positionLabel(container, card);
   place();
   const observer = new ResizeObserver(place);
   observer.observe(container.querySelector("img")!);
   observer.observe(card);
   return () => observer.disconnect();
 }, [active, detail]);

 const [time,title,place]=moments[active];
 return <>
 <section id="tenuta" className={c.location}>
 <h2 className={c.sectionHeading}>Il luogo</h2>
 <p className={c.eyebrow}>Ispra · Lago Maggiore</p>
 <h3>{weddingContent.venue.name}</h3>
 <p>{weddingContent.venue.entrance.label}</p>
 <Image className={c.ispra} src="/images/Ispra.svg" width={480} height={280} unoptimized
   alt="Ispra sulla sponda orientale del Lago Maggiore, a ovest di Varese. La A8 collega Milano e Varese. Cartina orientativa fuori scala."/>
 <p className={c.bodyCopy}>Per raggiungere l’ingresso corretto, utilizzate le indicazioni qui sotto.</p>
 <a className={c.button} href={weddingContent.venue.entrance.directions} target="_blank" rel="noopener noreferrer">Ottieni indicazioni</a>
 </section>
 {children}
 <section className={c.details} id="giornata">
 <h2 className={c.sectionHeading}>La giornata</h2>
 <div className={c.schedule}>
 <div>
   <p className={c.hint}>Tocca un numero per scoprire dove ci ritroviamo</p>
   <div ref={map} className={c.watercolor}>
     <div className={c.artwork}>
     <Image src={fallback?original:"/assets/tenuta-la-quassa.png"} unoptimized={fallback}
       onError={()=>setFallback(true)} onClick={()=>setDetail(null)} width={1200} height={1200}
       sizes="(max-width: 899px) 95vw, 600px"
       alt="Acquerello della tenuta con il parco, la grande quercia, il pozzo e le sale"/>
     {moments.map(([hour,name,room,x,y],i)=>
       <button type="button" className={c.pin} aria-label={[i+1,name,hour,room].join(" · ")}
         key={name} style={{left:x+"%",top:y+"%"}} aria-pressed={i===active}
         onClick={event=>{
           select(i);
           setPaused(false);
           setDetail(!matchMedia(stacked).matches || (active===i && detail)
             ? null : event.detail===0 ? "keyboard" : "timed");
         }}><span>{i+1}</span></button>)}
     </div>
     {detail && <div ref={label} className={c.mapLabel}
       onPointerEnter={()=>setPaused(true)} onPointerLeave={()=>setPaused(false)}
       onPointerCancel={()=>setPaused(false)}>
       <time>{time}</time><strong>{title}</strong>{place}
     </div>}
   </div>
   <small>Posizioni indicative</small>
 </div>
 <button type="button" className={c.toggle} aria-expanded={expanded} aria-controls="programma"
   onClick={()=>setExpanded(!expanded)}>{expanded?"Nascondi il programma":"Vedi il programma completo"}</button>
 <ol id="programma">{moments.map(([hour,name,room],i)=>
   <li key={name}><button type="button" onClick={()=>{select(i);setDetail(null)}} aria-pressed={active===i}>
     <span>{i+1}</span><div>{hour}<strong>{name}</strong>{room}</div>
   </button></li>)}</ol>
 </div></section></>
}
