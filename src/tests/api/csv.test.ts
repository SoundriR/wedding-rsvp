import {it,expect} from "vitest";
import {preview,columns} from "@spiel-wedding/util/weddingGuests";
const h=columns.join(";");
it("parses Excel BOM, quoted fields and empty columns",()=>{
 expect(preview("\uFEFF"+h+";\r\nMarco;Rossi;Caro;\"A; B\";SÌ;",[])[0].row.delegate).toBe(true);
 expect(preview(columns.join(",")+"\nLuca,Verdi,Caro,,",[])[0].error).toBe("");
});
it("refuses legacy headers and unexpected data",()=>{
 for(const head of [h.replace("Referente gruppo","Accompagnatore consentito"),h+";"]) expect(()=>preview(head+"\na;b;c;d;No;No;extra",[])).toThrow();
});
it("flags duplicates, invalid flags and second delegates",()=>{
 const r=preview(h+"\na;b;c;d;Si\na;b;c;d;No\nx;y;c;D;Sì\nu;v;c;;Si\ny;x;c;;maybe",[]);
 expect(r.filter(x=>x.error)).toHaveLength(4);
});

it.each([[" Sì ",true],["si",true],["sÌ",true],[" NO ",false],["",false]] as const)(
  "normalizza il pernottamento %s", (value,expected)=>{
    const [item]=preview("\uFEFF"+h+"\nAda;Demo;Cara;;No;"+value,[]);
    expect(item.error).toBe("");
    expect(item.row.overnight_stay).toBe(expected);
  }
);
it("accetta il vecchio formato e respinge valori ambigui e duplicati",()=>{
  const legacy=columns.slice(0,5).join(",")+"\nAda,Demo,Cara,,No";
  const [item]=preview(legacy,[]);
  expect(item.error).toBe("");
  expect(item.row.overnight_stay).toBe(false);
  expect(preview(h+"\nAda;Demo;Cara;;No;Forse",[])[0].error).toMatch(/Pernottamento/);
  const existing={...item.row,overnight_stay:true,guest_id:"1",status:"Accepted",notes:"",review:false,revision:0,history:"",is_active:true};
  expect(preview(legacy,[existing])[0].error).toMatch(/Duplicato/);
  expect(existing.overnight_stay).toBe(true);
});
