import {it,expect} from "vitest";
import {preview,columns} from "@spiel-wedding/util/weddingGuests";
const h=columns.join(";");
it("parses Excel BOM, quoted fields and empty columns",()=>{
 expect(preview("\uFEFF"+h+"\r\nMarco;Rossi;Caro;\"A; B\";SÌ;",[])[0].row.delegate).toBe(true);
 expect(preview(columns.join(",")+"\nLuca,Verdi,Caro,,",[])[0].error).toBe("");
});
it("refuses legacy headers and unexpected data",()=>{
 for(const head of [h.replace("Referente gruppo","Accompagnatore consentito"),h+";"]) expect(()=>preview(head+"\na;b;c;d;No;No;extra",[])).toThrow();
});
it("allows multiple delegates and flags duplicates and invalid values",()=>{
 const r=preview(h+"\na;b;c;d;Si\na;b;c;d;Si\nx;y;c;D;Sì\nu;v;c;;Si\ny;x;c;;maybe",[]);
 expect(r[2].error).toBe("");
 expect(r.filter(x=>x.error)).toHaveLength(3);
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
  expect(preview(legacy,[existing])[0].warning).toMatch(/omonimo/);
  expect(existing.overnight_stay).toBe(true);
});

it("preserva il saluto completo e segnala gli omonimi senza cognome",()=>{
  const greeting="Carissimi amici di una vita, siamo felici di avervi con noi! À bientôt, con l’affetto di sempre.";
  const [item]=preview(h+`\r\nAda;;" ${greeting} ";;No;Sì`,[]);
  expect(item.error).toBe("");
  expect(item.row).toMatchObject({lastName:null,greeting,overnight_stay:true});
  const csv=h+"\nAda;;Ciao Ada!;;No;No\n ADA ; ;Benvenuta;;No;No";
  const distinct = preview(csv,[]);
  expect(distinct.map(r=>r.error)).toEqual(["",""]);
  expect(distinct[1].warning).toMatch(/omonimo/);
});

it.each([[";;Benvenuti!", "Nome"], ["Ada;;", "Saluto"], ["Ada;;  \u00a0  ", "Saluto"]])("rifiuta nome o saluto mancanti (%s)", (row, field)=>{
  expect(preview(h+"\n"+row+";;No;No",[])[0].error).toContain(field);
});

it("reports physical lines after blank and quoted multiline fields", () => {
  const csv = columns.join(",") + '\r\n\r\nAda,,"Ciao,\r\nsei la ""benvenuta""!",,No,No\r\nPia,,Ciao,P,No,No,extra';
  const [quoted, malformed] = preview(csv, []);
  expect(quoted).toMatchObject({ line: 3, error: "", row: { greeting: 'Ciao,\r\nsei la "benvenuta"!' } });
  expect(malformed).toMatchObject({ line: 5, error: expect.stringContaining("numero di campi") });
});

it("shows malformed quotes and duplicated CSV lines", () => {
  const row = 'Marco,,"Caro Marco, a presto!",,No,No';
  const text = columns.join(",") + '\n' + row + '\n' + row + '\nAda,,"Ciao,,No,No';
  const result = preview(text, []);
  expect(result[0].row.greeting).toBe("Caro Marco, a presto!");
  expect(result[1].error).toMatch(/duplicata/);
  expect(result[2].error).toMatch(/virgolette/);
  expect(preview(columns.join(",") + '\nAda,,Cia"o,,No,No', [])[0].error).toMatch(/virgolette/);
});
