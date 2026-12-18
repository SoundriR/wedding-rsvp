import Papa from "papaparse";

export type Entry = { firstName:string; lastName:string; greeting:string; group:string; delegate:boolean };
export type Guest = Entry & { guest_id:string; status:string; notes:string; review:boolean; revision:number; history:string; is_active:boolean };
export const columns = ["Nome","Cognome","Saluto","Gruppo","Referente gruppo"];
const norm = (s:string) => s.trim().toLowerCase();
export function valid(x:Entry) {
  return x && [x.firstName,x.lastName,x.greeting].every(v=>typeof v==="string" && v.trim() && v.length<=100)
    && x.greeting.length<=80 && !x.greeting.includes(",") && !norm(x.greeting).endsWith(" "+norm(x.firstName))
    && typeof x.group==="string" && x.group.length<=200 && typeof x.delegate==="boolean" && (!x.delegate || !!x.group.trim());
}
export function preview(text:string, existing:Guest[]) {
  const csv=Papa.parse<string[]>(text.replace(/^\uFEFF/,""),{skipEmptyLines:"greedy",delimitersToGuess:[",",";"]});
  if(csv.errors.length || csv.data.length<2 || csv.data.length>1001) throw Error("CSV non valido o oltre 1000 righe.");
  const indexes=Array.from({length:Math.max(...csv.data.map(r=>r.length))},(_,i)=>i)
    .filter(i=>csv.data.some(r=>r[i]?.trim()));
  if(indexes.length!==5 || indexes.some((v,i)=>csv.data[0][v]!==columns[i])) throw Error("Intestazioni richieste: "+columns.join(" · "));
  const names=new Set(existing.map(g=>norm(g.firstName)+"|"+norm(g.lastName)));
  const groups=new Set(existing.filter(g=>g.delegate&&g.is_active).map(g=>norm(g.group)));
  return csv.data.slice(1).map((cells,i)=>{
    const [firstName,lastName,greeting,group,flag]=indexes.map(j=>cells[j]?.trim()??"");
    const row={firstName,lastName,greeting,group,delegate:/^s[iì]$/i.test(flag)};
    const name=norm(firstName)+"|"+norm(lastName);
    const error=!/^(s[iì]|no)?$/i.test(flag)?"Referente non valido":!valid(row)?"Controlla nome, cognome, saluto e gruppo":
      names.has(name)?"Duplicato o omonimo":row.delegate&&groups.has(norm(group))?"Referente già presente":"";
    names.add(name);
    if(row.delegate) groups.add(norm(group));
    return {row,error,line:i+2};
  });
}
