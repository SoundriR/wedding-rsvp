"use client";

import { Alert, Button, FileInput, Group, Modal, Paper, Stack, Table, Text, TextInput, Title } from "@mantine/core";
import { showNotification } from "@mantine/notifications";
import Papa from "papaparse";
import { useCallback, useEffect, useMemo, useState } from "react";

type ManagedGuest = { guest_id: string; firstName: string; lastName: string; organization_group: string | null; is_active: boolean; dietaryRestrictions: string | null; token_status: string; responses: Array<{ eventId: string; event: string; rsvp: string }> };
type Row = { firstName: string; lastName: string; group: string; include: boolean; duplicate: boolean };

const GuestManagement = () => {
  const [guests, setGuests] = useState<ManagedGuest[]>([]);
  const [csv, setCsv] = useState<File | null>(null);
  const [preview, setPreview] = useState<Row[]>([]);
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [group, setGroup] = useState("");
  const [links, setLinks] = useState<Array<{ guestId: string; name: string; url: string }>>([]);
  const [archiveUnavailable, setArchiveUnavailable] = useState(false);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<ManagedGuest | null>(null);
  const [editFields, setEditFields] = useState({ firstName: "", lastName: "", group: "" });

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/guests", { cache: "no-store" }).catch(() => null);
    if (!response?.ok) {
      showNotification({ color: "red", message: "Impossibile aggiornare la lista invitati." });
      return;
    }
    const result = await response.json();
    setGuests(result.guests as ManagedGuest[]);
    setArchiveUnavailable(result.archiveUnavailable === true);
    setLinks((result.links ?? []).flatMap((item: { guest_id: string; token: string }) => {
      const guest = (result.guests as ManagedGuest[]).find((candidate) => candidate.guest_id === item.guest_id);
      return guest?.is_active ? [{ guestId: guest.guest_id, name: `${guest.firstName} ${guest.lastName}`, url: `${window.location.origin}/invite/${item.token}` }] : [];
    }));
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const parseCsv = async () => {
    if (!csv) return;
    const parsed = Papa.parse<Record<string, string>>(await csv.text(), { header: true, skipEmptyLines: true });
    if (parsed.errors.length) { showNotification({ color: "red", message: "CSV non valido: controlla separatori e intestazioni." }); return; }
    const key = (row: Record<string, string>, ...keys: string[]) => {
      const entry = Object.entries(row).find(([header]) => keys.includes(header.trim().toLocaleLowerCase("it")));
      return entry?.[1]?.trim() ?? "";
    };
    const rows = parsed.data.map((row) => {
      const firstName = key(row, "nome", "first name", "firstname");
      const lastName = key(row, "cognome", "last name", "lastname", "surname");
      const group = key(row, "gruppo", "group");
      const duplicate = guests.some((guest) => guest.firstName.trim().toLocaleLowerCase("it") === firstName.toLocaleLowerCase("it") && guest.lastName.trim().toLocaleLowerCase("it") === lastName.toLocaleLowerCase("it") && (guest.organization_group ?? "").toLocaleLowerCase("it") === group.toLocaleLowerCase("it")) || parsed.data.filter((other) => key(other, "nome", "first name", "firstname").toLocaleLowerCase("it") === firstName.toLocaleLowerCase("it") && key(other, "cognome", "last name", "lastname", "surname").toLocaleLowerCase("it") === lastName.toLocaleLowerCase("it")).length > 1;
      return { firstName, lastName, group, duplicate, include: !!firstName && !!lastName && !duplicate };
    });
    setPreview(rows);
  };

  const importRows = async (rows: Array<{ firstName: string; lastName: string; group: string }>) => {
    if (!rows.length) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/guests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setPreview([]); setCsv(null); setName(""); setSurname(""); setGroup("");
      await refresh();
      const missing = (result.missingLinks ?? []) as Array<{ name: string }>;
      const summary = `Importati ${result.result?.created ?? 0}. Duplicati ignorati ${result.result?.duplicates ?? 0}.`;
      showNotification({
        color: missing.length ? "orange" : "teal",
        message: missing.length
          ? `${summary} Genera dalla lista i ${missing.length} link mancanti.`
          : summary,
      });
    } catch (error) { showNotification({ color: "red", message: error instanceof Error ? error.message : "Importazione non riuscita." }); }
    finally { setBusy(false); }
  };

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showNotification({ color: "teal", message: "Link copiato." });
    } catch {
      showNotification({ color: "orange", message: "Copia automatica non disponibile. Seleziona il link per copiarlo." });
    }
  };

  const createLink = async (guestId: string, active: boolean) => {
    if (active && !window.confirm("Rigenerare il link? Quello precedente verrà revocato.")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/guests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guestId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      showNotification({ color: "teal", message: "Link generato e disponibile nella lista." });
    } catch (error) {
      showNotification({ color: "red", message: error instanceof Error ? error.message : "Impossibile generare il link." });
    } finally {
      await refresh();
      setBusy(false);
    }
  };
  const deactivate = async (guest: ManagedGuest) => {
    if (!window.confirm(`Disattivare ${guest.firstName} ${guest.lastName}? Il link verrà revocato; l'anagrafica e le risposte resteranno.`)) return;
    const response = await fetch("/api/admin/guests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deactivateGuestId: guest.guest_id }) });
    if (response.ok) { await refresh(); showNotification({ color: "teal", message: "Invitato disattivato; le risposte sono state conservate." }); }
    else showNotification({ color: "red", message: "Disattivazione non riuscita." });
  };
  const saveEdit = async () => {
    if (!editing) return;
    const response = await fetch("/api/admin/guests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ edit: { guestId: editing.guest_id, ...editFields } }) });
    if (!response.ok) { showNotification({ color: "red", message: "Modifica non riuscita." }); return; }
    setEditing(null); await refresh(); showNotification({ color: "teal", message: "Anagrafica aggiornata." });
  };
  const groups = useMemo(() => Array.from(new Set(guests.map((guest) => guest.organization_group).filter((value): value is string => !!value))).sort((a,b) => a.localeCompare(b,"it")), [guests]);
  const linksByGuest = new Map(links.map((link) => [link.guestId, link.url]));
  const visible = useMemo(() => guests.filter((guest) => {
    const matchesSearch = `${guest.firstName ?? ""} ${guest.lastName ?? ""}`.toLocaleLowerCase("it").includes(search.toLocaleLowerCase("it"));
    const matchesGroup = !groupFilter || (guest.organization_group ?? "") === groupFilter;
    const matchesRsvp = !rsvpFilter || guest.responses.some((response) => rsvpFilter === "pending" ? response.rsvp === "No Response" : rsvpFilter === "accepted" ? response.rsvp === "Accepted" : response.rsvp === "Declined");
    return matchesSearch && matchesGroup && matchesRsvp;
  }).sort((a,b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`,"it")), [guests, search, groupFilter, rsvpFilter]);
  const totals = guests.reduce((acc, guest) => { acc.total++; if (!guest.is_active) return acc; const statuses = guest.responses.map((response) => response.rsvp); if (statuses.includes("Accepted")) acc.yes++; else if (statuses.length && statuses.every((status) => status === "Declined")) acc.no++; else acc.pending++; return acc; }, { total: 0, yes: 0, no: 0, pending: 0 });

  return <Stack mt="xl">
    <Title order={2}>Gestione invitati</Title>
    <Text>Persone {totals.total} · Confermati {totals.yes} · Declinati {totals.no} · In attesa {totals.pending}</Text>
    <Paper withBorder p="md"><Stack>
      <Title order={3}>Aggiungi invitato</Title>
      <Group grow><TextInput label="Nome" value={name} onChange={(e) => setName(e.currentTarget.value)} /><TextInput label="Cognome" value={surname} onChange={(e) => setSurname(e.currentTarget.value)} /><TextInput label="Gruppo (facoltativo)" value={group} onChange={(e) => setGroup(e.currentTarget.value)} /></Group>
      <Button loading={busy} disabled={!name.trim() || !surname.trim()} onClick={() => void importRows([{ firstName: name.trim(), lastName: surname.trim(), group }])}>Aggiungi e genera link</Button>
      <Title order={3}>Importa CSV</Title>
      <Text size="sm">Intestazioni supportate: Nome, Cognome, Gruppo (oppure First Name, Last Name, Group). I duplicati già presenti o ripetuti nel file sono esclusi in anteprima.</Text>
      <FileInput accept=".csv,text/csv" label="File CSV" value={csv} onChange={setCsv} />
      <Button variant="light" disabled={!csv} onClick={() => void parseCsv()}>Anteprima CSV</Button>
      {preview.length > 0 && <><Table.ScrollContainer minWidth={600}><Table><Table.Thead><Table.Tr><Table.Th>Importa</Table.Th><Table.Th>Nome</Table.Th><Table.Th>Cognome</Table.Th><Table.Th>Gruppo</Table.Th><Table.Th>Controllo</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{preview.map((row, index) => <Table.Tr key={index}><Table.Td><input aria-label={`Importa riga ${index + 1}`} type="checkbox" checked={row.include} onChange={(e) => setPreview((current) => current.map((item, i) => i === index ? { ...item, include: e.target.checked } : item))} /></Table.Td><Table.Td><TextInput value={row.firstName} onChange={(e) => setPreview((current) => current.map((item, i) => i === index ? { ...item, firstName: e.currentTarget.value, include: !!e.currentTarget.value && !!item.lastName } : item))} /></Table.Td><Table.Td><TextInput value={row.lastName} onChange={(e) => setPreview((current) => current.map((item, i) => i === index ? { ...item, lastName: e.currentTarget.value, include: !!e.currentTarget.value && !!item.firstName } : item))} /></Table.Td><Table.Td><TextInput value={row.group} onChange={(e) => setPreview((current) => current.map((item, i) => i === index ? { ...item, group: e.currentTarget.value } : item))} /></Table.Td><Table.Td>{row.duplicate ? "Possibile duplicato" : row.firstName && row.lastName ? "OK" : "Nome/cognome mancanti"}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer><Button loading={busy} onClick={() => void importRows(preview.filter((row) => row.include).map(({ firstName, lastName, group }) => ({ firstName, lastName, group })))}>Importa selezionati e genera link</Button></>}
    </Stack></Paper>
    {archiveUnavailable && <Alert color="orange">Archivio dei link temporaneamente non disponibile.</Alert>}
    {links.length > 0 && <Alert title="Link personali (recuperati dall'archivio cifrato)" color="blue"><Stack>{links.map((link) => <Group key={link.guestId} align="end"><TextInput style={{ flex: "1 1 12rem", minWidth: 0 }} label={link.name} value={link.url} readOnly onClick={(event) => event.currentTarget.select()} /><Button mt="md" variant="light" onClick={() => void copyLink(link.url)}>Copia</Button><Button mt="md" component="a" href={link.url} target="_blank" rel="noreferrer" variant="subtle">Apri</Button></Group>)}<Button onClick={() => { const csvText = `Nome,Link\n${links.map((link) => `"${link.name}","${link.url}"`).join("\n")}`; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csvText], { type: "text/csv" })); a.download = "link-invitati.csv"; a.click(); URL.revokeObjectURL(a.href); }}>Esporta tutti i link in CSV</Button></Stack></Alert>}
    <Group grow><TextInput label="Cerca" value={search} onChange={(e) => setSearch(e.currentTarget.value)} /><label>Gruppo<select aria-label="Filtra per gruppo" value={groupFilter} onChange={(e) => setGroupFilter(e.currentTarget.value)} style={{ display:"block",width:"100%",padding:".55rem",borderRadius:8 }}><option value="">Tutti i gruppi</option>{groups.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>RSVP<select aria-label="Filtra per stato RSVP" value={rsvpFilter} onChange={(e) => setRsvpFilter(e.currentTarget.value)} style={{ display:"block",width:"100%",padding:".55rem",borderRadius:8 }}><option value="">Tutti gli stati</option><option value="pending">In attesa</option><option value="accepted">Confermato</option><option value="declined">Declinato</option></select></label></Group>
    <Table.ScrollContainer minWidth={950}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Invitato</Table.Th><Table.Th>Gruppo</Table.Th><Table.Th>Link</Table.Th><Table.Th>Evento / RSVP</Table.Th><Table.Th>Note alimentari</Table.Th><Table.Th>Azioni</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{visible.map((guest) => <Table.Tr key={guest.guest_id}><Table.Td>{guest.firstName} {guest.lastName}{!guest.is_active && " · Disattivato"}</Table.Td><Table.Td>{guest.organization_group || "—"}</Table.Td><Table.Td>{!guest.is_active ? "Disattivato" : linksByGuest.has(guest.guest_id) ? "Disponibile" : archiveUnavailable ? "Archivio non disponibile" : "Link mancante"}</Table.Td><Table.Td>{guest.responses.map((response) => <div key={response.eventId}>{response.event}: {response.rsvp === "No Response" ? "In attesa" : response.rsvp === "Accepted" ? "Sì" : "No"}</div>)}</Table.Td><Table.Td>{guest.dietaryRestrictions || "—"}</Table.Td><Table.Td><Group gap="xs"><Button size="xs" variant="light" onClick={() => { setEditing(guest); setEditFields({ firstName: guest.firstName ?? "", lastName: guest.lastName ?? "", group: guest.organization_group ?? "" }); }}>Modifica</Button><Button size="xs" disabled={!guest.is_active || busy} onClick={() => void createLink(guest.guest_id, guest.token_status === "active")}>{linksByGuest.has(guest.guest_id) ? "Rigenera link" : "Genera link"}</Button>{guest.is_active && <Button size="xs" color="red" variant="subtle" onClick={() => void deactivate(guest)}>Disattiva</Button>}</Group></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>
    <Modal opened={!!editing} onClose={() => setEditing(null)} title="Modifica invitato" centered><Stack><TextInput label="Nome" value={editFields.firstName} onChange={(e) => setEditFields((current) => ({ ...current, firstName: e.currentTarget.value }))} /><TextInput label="Cognome" value={editFields.lastName} onChange={(e) => setEditFields((current) => ({ ...current, lastName: e.currentTarget.value }))} /><TextInput label="Gruppo (facoltativo)" value={editFields.group} onChange={(e) => setEditFields((current) => ({ ...current, group: e.currentTarget.value }))} /><Button onClick={() => void saveEdit()} disabled={!editFields.firstName.trim() || !editFields.lastName.trim()}>Salva</Button></Stack></Modal>
  </Stack>;
};

export default GuestManagement;
