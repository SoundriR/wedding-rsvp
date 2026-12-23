import Papa from "papaparse";
import { guestGreeting } from "./invitation";

export type Entry = { firstName: string; lastName?: string | null; greeting: string; group: string; delegate: boolean; overnight_stay?: boolean };
export type Guest = Entry & { lastName: string | null; overnight_stay: boolean; guest_id: string; status: string; notes: string; review: boolean; revision: number; history: string; is_active: boolean };
export const columns = ["Nome", "Cognome", "Saluto", "Gruppo", "Referente gruppo", "Pernottamento"];
const norm = (value?: string | null) => (value ?? "").trim().toLowerCase();
const nameKey = (row: Entry) => JSON.stringify([norm(row.firstName), norm(row.lastName)]);

export function guestName({ firstName, lastName }: Pick<Entry, "firstName" | "lastName">) {
  return [firstName.trim(), lastName?.trim()].filter(Boolean).join(" ");
}

export function guestEntryKey(row: Entry) {
  return JSON.stringify([row.firstName.trim(), row.lastName?.trim() || null, guestGreeting(row.greeting),
    row.group.trim(), row.delegate, row.overnight_stay ?? false]);
}

function invalidField(row: Entry) {
  if (!row || typeof row.firstName !== "string" || !row.firstName.trim() || row.firstName.trim().length > 100) return "Nome";
  if (row.lastName != null && (typeof row.lastName !== "string" || row.lastName.trim().length > 100)) return "Cognome";
  if (typeof row.greeting !== "string" || !guestGreeting(row.greeting)) return "Saluto";
  if (typeof row.group !== "string" || row.group.trim().length > 200) return "Gruppo";
  if (typeof row.delegate !== "boolean" || (row.delegate && !row.group.trim())) return "Referente gruppo";
  if (row.overnight_stay !== undefined && typeof row.overnight_stay !== "boolean") return "Pernottamento";
}

export function valid(row: Entry) {
  return !invalidField(row);
}

export type CsvRow = { row: Entry & { lastName: string | null }; error: string; warning: string; line: number };

export function preview(text: string, existing: Guest[]): CsvRow[] {
  const csv = text.replace(/^\uFEFF/, "");
  const header = csv.split(/\r\n|\n|\r/, 1)[0];
  const format = [",", ";"].map(delimiter => ({
    delimiter,
    parsed: Papa.parse<string[]>(header, { delimiter }),
  })).find(({ parsed }) => {
    const cells = parsed.data[0];
    return !parsed.errors.length && [5, 6].includes(cells?.length) &&
      cells.every((value, index) => value === columns[index]);
  });
  if (!format) throw Error("Riga 1 · Intestazioni richieste: " + columns.join(" · "));
  const width = format.parsed.data[0].length;
  const cell = `(?:"[^"]*(?:""[^"]*)*"|[^"${format.delimiter}\\r\\n]*)`;
  const syntax = new RegExp(`^${cell}(?:${format.delimiter}${cell})*$`);
  const rows: CsvRow[] = [];
  const exact = new Set(existing.map(guestEntryKey));
  const names = new Set(existing.map(nameKey));
  const groups = new Set(existing.filter(g => g.delegate && g.is_active).map(g => norm(g.group)));
  const seen = new Set<string>();
  let cursor = 0;
  let line = 1;

  Papa.parse<string[]>(csv, {
    delimiter: format.delimiter,
    step({ data: cells, errors, meta }, parser) {
      const currentLine = line;
      const record = csv.slice(cursor, meta.cursor);
      line += (record.match(/\r\n|\n|\r/g) ?? []).length;
      cursor = meta.cursor;
      if (currentLine === 1 || (cells.length === 1 && !cells[0].trim() && !errors.length)) return;
      if (rows.length === 1000) {
        parser.abort();
        throw Error("Sono ammesse al massimo 1000 righe.");
      }
      const [firstName = "", lastName, greeting = "", group = "", flag = "", stay = ""] = cells.map(cell => cell.trim());
      const row = {
        firstName, lastName: lastName || null, greeting, group,
        delegate: /^s[iì]$/i.test(flag), overnight_stay: /^s[iì]$/i.test(stay),
      };
      const key = guestEntryKey(row);
      const name = nameKey(row);
      const family = norm(group);
      const field = invalidField(row);
      let error = "";
      let warning = "";
      if (errors.length || !syntax.test(record.replace(/(?:\r\n|\n|\r)$/, ""))) error = "CSV · virgolette non valide";
      else if (cells.length !== width && !(width === 6 && cells.length === 5)) error = "CSV · numero di campi errato";
      else if (!/^(s[iì]|no)?$/i.test(flag)) error = "Referente gruppo · usa Sì o No";
      else if (!/^(s[iì]|no)?$/i.test(stay)) error = "Pernottamento · usa Sì o No";
      else if (field) error = field + " · valore mancante o non valido";
      else if (seen.has(key)) error = "Riga duplicata nel file";
      else if (exact.has(key)) warning = "Riga già presente in dashboard";
      else if (row.delegate && groups.has(family)) error = "Referente gruppo · già presente";
      else if (names.has(name)) warning = "Possibile omonimo · verifica l’anagrafica";

      if (!error) {
        seen.add(key);
        names.add(name);
        if (row.delegate) groups.add(family);
      }
      rows.push({ row, error, warning, line: currentLine });
    },
  });
  if (!rows.length) throw Error("Il CSV non contiene anagrafiche.");
  return rows;
}

export function hasDietaryNote(person: Guest) {
  return person.is_active && person.status === "Accepted" && Boolean(person.notes.trim());
}
