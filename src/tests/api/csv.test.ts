import {it,expect} from "vitest";
import {preview,columns} from "@spiel-wedding/util/weddingGuests";
const h=columns.join(";");
it("parses Excel BOM, quoted fields and empty columns",()=>{
 expect(preview("\uFEFF"+h+";\r\nMarco;Rossi;Caro;\"A; B\";SÌ;",[])[0].row.delegate).toBe(true);
 expect(preview(columns.join(",")+"\nLuca,Verdi,Caro,,",[])[0].error).toBe("");
});
it("refuses legacy headers and unexpected data",()=>{
 for(const head of [h.replace("Referente gruppo","Accompagnatore consentito"),h+";"]) expect(()=>preview(head+"\na;b;c;d;No;extra",[])).toThrow();
});
it("flags duplicates, invalid flags and second delegates",()=>{
 const r=preview(h+"\na;b;c;d;Si\na;b;c;d;No\nx;y;c;D;Sì\nu;v;c;;Si\ny;x;c;;maybe",[]);
 expect(r.filter(x=>x.error)).toHaveLength(4);
});
