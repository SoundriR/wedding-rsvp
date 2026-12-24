"use client";

import {
  Button,
  Checkbox,
  Group,
  Drawer,
  Modal,
  Portal,
  NativeSelect,
  Select,
  Stack,
  TextInput,
  FileInput,
} from "@mantine/core";
import { IconMoon, IconRefresh } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@mantine/hooks";
import styles from "./dashboard.module.css";
import { copyInvite } from "./copyInvite";
import { auditInvitations, type AuditReport } from "./auditInvitations";
import { guestGreeting, invitationUrl } from "@spiel-wedding/util/invitation";
import Papa from "papaparse";
import { columns, guestName, hasDietaryNote, Entry, Guest, preview, valid } from "@spiel-wedding/util/weddingGuests";

const empty: Entry = {
  firstName: "",
  lastName: "",
  greeting: "",
  group: "",
  delegate: false,
  overnight_stay: false,
};
const labels: Record<string, string> = {
  "No Response": "In attesa",
  Accepted: "Presente",
  Declined: "Assente",
};
const options = Object.entries(labels).map(([value, label]) => ({ value, label }));
const endpoint = "/api/admin/guests";

export default function GuestManagement({
  logout,
  publicOrigin,
}: {
  logout: () => Promise<void>;
  publicOrigin?: string;
}) {
  const [people, setPeople] = useState<Guest[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState<Guest>();
  const [resolve, setResolve] = useState<string | null>(null);
  const [rows, setRows] = useState<ReturnType<typeof preview>>([]);
  const [audit, setAudit] = useState<AuditReport>();
  const [auditProgress, setAuditProgress] = useState<number | null>(null);
  const auditController = useRef<AbortController | null>(null);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [panel, show] = useState<
    | "Menu"
    | "Filtri"
    | "Importa CSV"
    | "Dettaglio"
    | "Aggiungi invitato"
    | "Modifica invitato"
    | "Copia manuale"
    | null
  >(null);
  const mobile = useMediaQuery("(max-width: 48em)");
  const [archiveError, setArchiveError] = useState(false);
  const [generalQuery, searchGeneral] = useState("");
  const [foodQuery, searchFood] = useState("");
  const [returnScroll, setReturnScroll] = useState<number | null>(null);
  const dietary = returnScroll !== null;
  const query = dietary ? foodQuery : generalQuery;
  const search = dietary ? searchFood : searchGeneral;
  const [status, filter] = useState<string | null>(null);
  const [family, choose] = useState<string | null>(null);
  const [delegates, only] = useState(false);
  const [inactive, setInactive] = useState(false);
  const [notes, setNotes] = useState(false);
  const [review, setReview] = useState(false);
  const [stay, setStay] = useState("");
  const [availability, setAvailability] = useState("");
  const [csvOpen, setCsvOpen] = useState(false);
  const compact =
    mobile && (panel === "Menu" || panel === "Copia manuale" || panel === "Filtri");
  const groups = Array.from(new Set(people.map((g) => g.group).filter(Boolean)));
  const [groupSearch, setGroupSearch] = useState("");
  const cleanGroup = groupSearch.trim().replace(/\s+/g, " ");
  const matches = groups.filter(
    (g) => g.trim().replace(/\s+/g, " ").toLowerCase() === cleanGroup.toLowerCase(),
  );
  function returnToList() {
    const top = returnScroll ?? 0;
    setReturnScroll(null);
    requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
  }
  function clear() {
    search("");
    filter(null);
    choose(null);
    only(false);
    setInactive(false);
    setNotes(false);
    setReview(false);
    setStay("");
    setAvailability("");
  }
  function close() {
    if (busy) return;
    setCsvOpen(false);
    setGroupSearch("");
    show(null);
    reset();
    setRows([]);
    setAudit(undefined);
    if (ready) setMessage("");
  }
  async function load() {
    const res = await fetch(endpoint, { cache: "no-store" });
    if (!res.ok) throw Error("Sessione scaduta. Riapri Admin.");
    const data = await res.json();
    setPeople(data.guests);
    setReady(true);
    const origin = publicOrigin || process.env.CANONICAL_ORIGIN;
    const unavailable =
      process.env.NODE_ENV === "production" &&
      (!origin ||
        !/^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(origin) ||
        /\.(localhost|local|internal)$/.test(origin));
    setLinks(
      unavailable
        ? {}
        : Object.fromEntries(
            data.links.map((x: { guest_id: string; token: string }) => [
              x.guest_id,
              invitationUrl(origin || window.location.origin, x.token),
            ]),
          ),
    );
    setArchiveError(unavailable || !!data.archiveUnavailable);
    return data as { guests: Guest[]; links: { guest_id: string; token: string }[]; archiveUnavailable?: boolean };
  }
  useEffect(() => {
    void load().catch(() =>
      setMessage("Elenco non disponibile. Ricarica o riapri Admin."),
    );
  }, [publicOrigin]);
  useEffect(() => () => auditController.current?.abort(), []);
  useEffect(() => {
    if (message !== "Link copiato" && message !== "Salvataggio completato.") return;
    const timer = setTimeout(() => setMessage(""), 2400);
    return () => clearTimeout(timer);
  }, [message]);
  function reset() {
    setEditing(undefined);
    setDraft(empty);
    setResolve(null);
  }
  async function save(body: unknown, importing = false) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Errore di salvataggio.");
        return;
      }
      try {
        const { guests } = await load();
        if (importing) {
          setMessage(data.alreadyImported ? "Questo file è già stato importato. I link sono invariati." : "Importazione completata. I link sono disponibili nella dashboard.");
          return;
        }
        const current = guests.find((g) => g.guest_id === editing?.guest_id);
        if (current?.is_active) {
          setEditing(current);
          setResolve(null);
          setGroupSearch("");
          show("Dettaglio");
        } else close();
        setMessage("Salvataggio completato.");
      } catch {
        close();
        setReady(false);
        setMessage("Dati salvati. Ricarica per aggiornare l’elenco.");
      }
    } catch {
      setMessage("Controlla i dati e ricarica prima di riprovare.");
    } finally {
      setBusy(false);
    }
  }
  async function runAudit() {
    const origin = publicOrigin || process.env.CANONICAL_ORIGIN || window.location.origin;
    if (origin !== window.location.origin) {
      setMessage("Apri la dashboard sul dominio dei link per eseguire l’audit.");
      return;
    }
    const controller = new AbortController();
    auditController.current = controller;
    setAudit(undefined);
    setAuditProgress(0);
    setBusy(true);
    setMessage("");
    try {
      const { guests, links, archiveUnavailable } = await load();
      if (archiveUnavailable) throw Error();
      setAudit(await auditInvitations(rows, guests, links, origin, controller.signal, setAuditProgress));
    } catch {
      setMessage(controller.signal.aborted ? "Audit interrotto." : "Audit non completato. Verifica sessione e archivio.");
    } finally {
      auditController.current = null;
      setAuditProgress(null);
      setBusy(false);
    }
  }
  const active = people.filter((p) => p.is_active);
  const reviews = active.filter((g) => g.review).length;
  const linkFor = (g: Guest) => (g.is_active ? links[g.guest_id] : undefined);
  const term = query.trim().toLowerCase();
  const visible = people.filter((p) => {
    if (![guestName(p), p.group].filter(Boolean).join(" ").toLowerCase().includes(term)) return false;
    if (dietary) return hasDietaryNote(p);
    return (
      p.is_active !== inactive &&
      (!family || p.group === family) &&
      (!status || status === p.status) &&
      (!delegates || p.delegate) &&
      (!stay || p.overnight_stay === (stay === "yes")) &&
      (!notes || p.notes.trim()) &&
      (!review || p.review) &&
      (!availability || Boolean(linkFor(p)) === (availability === "yes"))
    );
  });
  const filtered = !!(
    inactive ||
    query ||
    family ||
    status ||
    delegates ||
    stay ||
    notes ||
    review ||
    availability
  );
  const name = guestName;
  const answer = (p: Guest) => (p.is_active ? labels[p.status] : "Disattivato");
  const url = editing && linkFor(editing);
  const greeting = guestGreeting(editing?.greeting);
  function details(g: Guest) {
    setMessage("");
    setEditing(g);
    show("Dettaglio");
  }
  async function copy(g: Guest) {
    const link = linkFor(g);
    if (!link) return;
    const result = copyInvite(link);
    setMessage("");
    const reason = await result;
    if (!reason) {
      setMessage("Link copiato");
      return;
    }
    setEditing(g);
    setMessage(reason);
    show("Copia manuale");
  }
  function edit(g: Guest) {
    const { firstName, lastName, group, greeting, delegate, overnight_stay } = g;
    setDraft({ firstName, lastName, group, greeting, delegate, overnight_stay });
    setGroupSearch(group);
    setMessage("");
    show("Modifica invitato");
  }
  function download() {
    const data = visible.map((p) => [
      p.firstName,
      p.lastName ?? "",
      guestGreeting(p.greeting),
      p.group,
      p.delegate ? "Sì" : "No",
      p.overnight_stay ? "Sì" : "No",
      answer(p),
      p.notes,
      "",
    ]);
    const csv = Papa.unparse(
      { fields: [...columns, "Stato", "Esigenze", "Link"], data },
      { delimiter: ";", escapeFormulae: true },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "invitati.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const feedback = (
    <div
      role="status"
      aria-live="polite"
      className={message ? (ready && !panel ? styles.toast : styles.feedback) : undefined}
    >
      {message}
    </div>
  );
  return (
    <div className={styles.page}>
      <Portal target="#guest-menu">
        <button
          className={styles.menu}
          onClick={() => {
            if (ready) setMessage("");
            show("Menu");
          }}
        >
          Menu ☰
        </button>
      </Portal>
      <div className={styles.line}>
        <h1>{dietary ? "Esigenze alimentari" : "Invitati"}</h1>
        {!dietary && <Button
          disabled={!ready || busy}
          onClick={() => {
            setMessage("");
            show("Aggiungi invitato");
          }}
        >
          + Aggiungi
        </Button>}
      </div>
      {!panel && feedback}
      {ready &&
        process.env.NODE_ENV === "development" &&
        !process.env.CANONICAL_ORIGIN && (
          <small className={styles.local}>Link locali di prova, validi solo sulla rete di sviluppo.</small>
        )}
      {archiveError && (
        <p role="alert">
          Archivio link non disponibile. Ricarica prima di generare link.
        </p>
      )}
      {!ready ? (
        !message && (
          <p role="status" aria-live="polite">
            Caricamento…
          </p>
        )
      ) : (
        <>
          {dietary ? <p>Presenti con note alimentari</p> : <>
          <div className={styles.counts}>
            {["Accepted", "No Response", "Declined"].map((key, i) => (
              <button
                key={key}
                aria-pressed={status === key}
                onClick={() => {
                  setInactive(false);
                  filter(status === key ? null : key);
                }}
              >
                <b>{active.filter((g) => g.status === key).length}</b>
                {["Presenti", "In attesa", "Assenti"][i]}
              </button>
            ))}
          </div>
          {reviews > 0 && (
            <button
              className={styles.review}
              aria-pressed={review}
              onClick={() => {
                setInactive(false);
                setReview(!review);
              }}
            >
              {reviews} da verificare {review ? "×" : "›"}
            </button>
          )}
          </>}
          <div className={styles.search}>
            <TextInput
              flex={1}
              type="search"
              rightSection={
                query ? (
                  <button
                    aria-label="Cancella ricerca"
                    className={styles.erase}
                    onClick={() => search("")}
                  >
                    ×
                  </button>
                ) : null
              }
              rightSectionWidth={44}
              aria-label="Cerca nome o gruppo"
              placeholder="Cerca nome o gruppo"
              value={query}
              onChange={(e) => search(e.currentTarget.value)}
            />
            {!dietary && <Button
              variant="outline"
              onClick={() => {
                setMessage("");
                show("Filtri");
              }}
            >
              Filtri
            </Button>}
          </div>
          {(filtered || dietary) && (
            <button className={styles.back} onClick={dietary ? returnToList : clear}>
              ← {dietary ? "Torna all’elenco" : review ? "Tutti gli invitati" : "Azzera filtri"}
            </button>
          )}
          {!dietary && review && <h2>Da verificare</h2>}
          <div className={styles.caption} aria-live="polite">
            {dietary ? visible.length + (visible.length === 1 ? " invitato" : " invitati") + " con esigenze alimentari" : <>
              {filtered && visible.length + (visible.length === 1 ? " risultato · " : " risultati · ")}
              {active.length} {active.length === 1 ? "invitato attivo" : "invitati attivi"}
            </>}
          </div>
          {!visible.length && (
            <p>{dietary ? "Nessun presente con note alimentari per questa ricerca." : filtered ? "Nessun risultato." : "Nessun invitato attivo."}</p>
          )}
          {visible.map((g) => (
            <div key={g.guest_id} className={styles.row}>
              <button className={styles.person} onClick={() => details(g)}>
                <strong>
                  {name(g)}
                  {g.overnight_stay && (
                    <IconMoon className={styles.moon} size={17} stroke={1.7}
                      role="img" aria-label="Pernottamento in tenuta" />
                  )}
                </strong>
                {dietary ? g.group && <span>{g.group}</span> : <span>
                  <span
                    className={
                      g.is_active && g.status === "Accepted" ? styles.accepted : undefined
                    }
                  >
                    {answer(g)}
                  </span>
                  {g.group && " · " + g.group}
                  {g.review && <span className={styles.warning}> · Da verificare</span>}
                </span>}

                {dietary && <span className={styles.food}>{g.notes}</span>}
              </button>
              {!dietary && (
                <Button
                  variant="outline"
                  onClick={() => (linkFor(g) ? copy(g) : details(g))}
                >
                  {linkFor(g) ? "Copia link" : "Verifica"}
                </Button>
              )}
            </div>
          ))}
        </>
      )}
      <Drawer
        closeOnEscape={!confirmReset}
        trapFocus={!confirmReset}
        opened={!!panel}
        onClose={close}
        title={panel}
        closeButtonProps={{ "aria-label": "Chiudi", disabled: busy }}
        position={compact ? "bottom" : "right"}
        size={mobile ? (compact ? "auto" : "100%") : "30rem"}
        classNames={{
          content: compact ? styles.compact : styles.sheet,
          header: styles.header,
          title: styles.title,
        }}
      >
        <Stack>
          {panel && feedback}
          {panel === "Menu" && (
            <>
              {!dietary && <Button
                variant="outline"
                disabled={!ready}
                onClick={() => {
                  setReturnScroll(window.scrollY);
                  searchFood("");
                  close();
                  window.scrollTo({top: 0, behavior: "instant"});
                }}
              >
                Esigenze alimentari
              </Button>}
              <Button
                variant="outline"
                aria-expanded={csvOpen}
                onClick={() => setCsvOpen(!csvOpen)}
              >
                Gestione CSV
              </Button>
              {csvOpen && (
                <>
                  <Button
                    variant="outline"
                    disabled={!ready}
                    onClick={() => show("Importa CSV")}
                  >
                    Importa CSV
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!ready || !visible.length}
                    onClick={download}
                  >
                    Esporta selezione CSV ({visible.length})
                  </Button>
                </>
              )}
              <Button component="a" variant="outline" href="/">
                Torna al sito
              </Button>
              <form action={logout}>
                <Button fullWidth type="submit">
                  Esci
                </Button>
              </form>
            </>
          )}
          {panel === "Filtri" && (
            <>
              <NativeSelect
                label="Stato invitato"
                description="I disattivati sono esclusi dai conteggi e non possono rispondere."
                data={["Attivi", "Disattivati"]}
                value={inactive ? "Disattivati" : "Attivi"}
                onChange={(e) => {
                  const off = e.target.value === "Disattivati";
                  setInactive(off);
                  if (off) {
                    filter(null);
                    setAvailability("");
                  }
                }}
              />
              <NativeSelect
                label="Pernottamento in tenuta"
                description={`Pernottamenti assegnati: ${people.filter(g => g.overnight_stay).length} (totale, inclusi disattivati)`}
                data={[
                  {value: "", label: "Tutti"},
                  {value: "yes", label: "Con pernottamento"},
                  {value: "no", label: "Senza pernottamento"},
                ]}
                value={stay}
                onChange={(e) => setStay(e.currentTarget.value)}
              />
              <NativeSelect
                label="Risposta RSVP"
                disabled={inactive}
                data={[{ value: "", label: "Tutti" }, ...options]}
                value={status || ""}
                onChange={(e) => filter(e.target.value || null)}
              />
              <NativeSelect
                label="Gruppo"
                data={[{ value: "", label: "Tutti" }, ...groups]}
                value={family || ""}
                onChange={(e) => choose(e.target.value || null)}
              />
              <NativeSelect
                label="Link personale"
                disabled={inactive || archiveError}
                data={[
                  { value: "", label: "Tutti" },
                  { value: "yes", label: "Disponibile" },
                  { value: "no", label: "Non disponibile" },
                ]}
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
              />
              <Checkbox
                label="Solo referenti"
                checked={delegates}
                onChange={(e) => only(e.currentTarget.checked)}
              />
              <Checkbox
                label="Note alimentari"
                checked={notes}
                onChange={(e) => setNotes(e.currentTarget.checked)}
              />
              <Checkbox
                label="Da verificare"
                checked={review}
                onChange={(e) => setReview(e.currentTarget.checked)}
              />
              <Button variant="outline" onClick={clear}>
                Azzera filtri
              </Button>
              <Button onClick={close}>Mostra risultati ({visible.length})</Button>
            </>
          )}
          {panel === "Copia manuale" && url && (
            <>
              {typeof navigator.share === "function" && (
                <Button
                  onClick={() =>
                    navigator.share({ url }).catch((error) => {
                      if (error.name !== "AbortError")
                        setMessage("Condivisione non disponibile.");
                    })
                  }
                >
                  Condividi
                </Button>
              )}
              <TextInput
                label="Seleziona e copia il link"
                readOnly
                value={url}
                data-autofocus
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
              />
            </>
          )}
          {panel === "Dettaglio" && editing && (
            <>
              <h2>{name(editing)}</h2>
              <strong>{answer(editing)}</strong>
              {(editing.review || !greeting || (editing.is_active && !url)) && (
                <Stack gap="xs" className={styles.invite}>
                  <strong>Cosa verificare</strong>
                  {editing.review && (
                    <div>
                      <strong>Risposta di partecipazione da verificare</strong>
                      <p>I dati salvati in precedenza non consentono di stabilire con certezza la partecipazione. Controllali e seleziona la risposta corretta in Modifica dati.</p>
                      {editing.history && (
                        <details>
                          <summary>Dati della risposta precedente</summary>
                          {editing.history}
                        </details>
                      )}
                    </div>
                  )}
                  {!greeting && (
                    <div>Saluto mancante. Inseriscilo in Modifica dati.</div>
                  )}
                  {editing.is_active && !url && (
                    <div>
                      {archiveError
                        ? "Archivio non raggiungibile. Ricarica la pagina."
                        : "Link non disponibile. Generarne uno nuovo revoca eventuali link precedenti."}
                    </div>
                  )}
                </Stack>
              )}
              <div className={styles.caption}>Invito personale</div>
              <div className={styles.invite}>
                {greeting && <em className={styles.greeting}>{greeting}</em>}
                {url ? (
                  <Group grow>
                    <Button onClick={() => copy(editing)}>Copia link</Button>
                    <Button
                      component="a"
                      variant="outline"
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Apri invito
                    </Button>
                  </Group>
                ) : (
                  editing.is_active && (
                    <Button
                      disabled={busy || archiveError}
                      onClick={() => {
                        if (
                          confirm(
                            "Generare il link per " +
                              name(editing) +
                              "? Eventuali link precedenti saranno revocati.",
                          )
                        )
                          void save({ guestId: editing.guest_id });
                      }}
                    >
                      {archiveError ? "Archivio non disponibile" : "Genera link"}
                    </Button>
                  )
                )}
              </div>
              <div className={styles.caption}>Partecipazione</div>
              {editing.group && (
                <div className={styles.line}>
                  Gruppo <strong>{editing.group}</strong>
                </div>
              )}
              <div className={styles.line}>
                Referente del gruppo <strong>{editing.delegate ? "Sì" : "No"}</strong>
              </div>
              <div className={styles.line}>
                Pernottamento in tenuta <strong>{editing.overnight_stay ? "Sì" : "No"}</strong>
              </div>
              {editing.notes.trim() && (
                <>
                  <div className={styles.caption}>Esigenze alimentari</div>
                  <div className={styles.note}>{editing.notes}</div>
                </>
              )}
              <Button variant="outline" disabled={busy} onClick={() => edit(editing)}>
                Modifica dati
              </Button>
              {editing.is_active && (
                <details>
                  <summary>Altre azioni</summary>
                  <Stack>
                    {["Accepted", "Declined"].includes(editing.status) && (
                      <>
                        <Button variant="outline" disabled={busy} leftSection={<IconRefresh size={16} />}
                          onClick={() => setConfirmReset(true)}>
                          Resetta risposta RSVP
                        </Button>
                        <Modal opened={confirmReset} onClose={() => setConfirmReset(false)}
                          title="Resettare la risposta RSVP?" centered withCloseButton={false}>
                          <Stack>
                            <p>La risposta attuale di {name(editing)} e le eventuali note alimentari associate verranno rimosse. L&apos;invitato tornerà nello stato In attesa e potrà rispondere nuovamente utilizzando lo stesso link personale, nel rispetto delle scadenze RSVP.</p>
                            <Group justify="flex-end">
                              <Button data-autofocus variant="default" onClick={() => setConfirmReset(false)}>Annulla</Button>
                              <Button loading={busy} onClick={() => {
                                setConfirmReset(false);
                                void save({ resetGuestId: editing.guest_id, revision: editing.revision });
                              }}>Resetta risposta</Button>
                            </Group>
                          </Stack>
                        </Modal>
                      </>
                    )}
                    {url && (
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          if (
                            confirm(
                              "Rigenerare il link di " +
                                name(editing) +
                                "? Il precedente sarà revocato.",
                            )
                          )
                            void save({ guestId: editing.guest_id });
                        }}
                      >
                        Rigenera link
                      </Button>
                    )}
                    <Button
                      color="red"
                      variant="light"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            "Disattivare " +
                              name(editing) +
                              "? Il link sarà revocato e saranno esclusi accesso, risposte e deleghe. Non è prevista riattivazione dalla dashboard.",
                          )
                        )
                          void save({ deactivateGuestId: editing.guest_id });
                      }}
                    >
                      Disattiva
                    </Button>
                  </Stack>
                </details>
              )}
            </>
          )}
          {(panel === "Modifica invitato" || panel === "Aggiungi invitato") && (
            <>
              <Stack>
                {(["firstName", "lastName", "greeting"] as const).map((k, i) => (
                  <TextInput
                    key={k}
                    label={k === "greeting" ? "Saluto personalizzato" : columns[i]}
                    required={k !== "lastName"}
                    placeholder={k === "greeting" ? "Caro Leonardo" : undefined}
                    description={k === "greeting" ? "Scrivi il saluto esattamente come vuoi che compaia nell'invito." : undefined}
                    value={draft[k] ?? ""}
                    onChange={(e) => setDraft({ ...draft, [k]: e.currentTarget.value })}
                  />
                ))}
              </Stack>
              <Select
                label="Gruppo"
                searchable
                clearable
                placeholder="Nessun gruppo"
                searchValue={groupSearch}
                onSearchChange={setGroupSearch}
                value={draft.group || null}
                comboboxProps={{
                  withinPortal: false,
                  middlewares: { flip: true, shift: true },
                }}
                maxDropdownHeight={175}
                data={Array.from(
                  new Set([...groups, ...(draft.group ? [draft.group] : [])]),
                )
                  .map((value) => ({ value, label: value }))
                  .concat(
                    cleanGroup && !matches.length && cleanGroup !== draft.group
                      ? [
                          {
                            value: cleanGroup,
                            label: " + Crea gruppo «" + cleanGroup + "»",
                          },
                        ]
                      : [],
                  )}
                filter={({ options, search }) =>
                  options.filter(
                    (o) =>
                      "value" in o &&
                      (matches.includes(o.value) ||
                        o.value.toLowerCase().includes(search.trim().toLowerCase())),
                  )
                }
                onChange={(value) => {
                  const group = value || "";
                  setGroupSearch(group);
                  setDraft({
                    ...draft,
                    group,
                    delegate: !!group && group === draft.group && draft.delegate,
                  });
                }}
              />
              <Checkbox
                className={styles.delegate}
                radius="xl"
                label="Referente del gruppo"
                disabled={!draft.group}
                description="Può rispondere anche per gli altri invitati attivi del gruppo. Se cambi gruppo devi confermare di nuovo il ruolo."
                checked={draft.delegate}
                onChange={(e) =>
                  setDraft({ ...draft, delegate: e.currentTarget.checked })
                }
              />
              <NativeSelect
                label="Pernottamento in tenuta"
                data={["No", "Sì"]}
                value={draft.overnight_stay ? "Sì" : "No"}
                onChange={(e) => setDraft({ ...draft, overnight_stay: e.currentTarget.value === "Sì" })}
              />
              {editing?.review && (
                <>
                  <p>Dati della risposta precedente · {editing.history}</p>
                  <Select
                    label="Esito della verifica"
                    placeholder="Mantieni da verificare"
                    clearable
                    description="Seleziona la risposta corretta dopo aver controllato i dati."
                    data={options}
                    value={resolve}
                    onChange={setResolve}
                  />
                </>
              )}
              <Group>
                <Button
                  disabled={!valid(draft) || busy}
                  onClick={() =>
                    save(
                      editing
                        ? {
                            edit: {
                              ...draft,
                              guestId: editing.guest_id,
                              resolve,
                              revision: editing.revision,
                            },
                          }
                        : { rows: [draft] },
                    )
                  }
                >
                  {editing ? "Salva" : "Aggiungi e genera link"}
                </Button>
                {editing && (
                  <Button variant="light" onClick={close}>
                    Annulla
                  </Button>
                )}
              </Group>
            </>
          )}
          {panel === "Importa CSV" && (
            <>
              <FileInput
                disabled={!ready || busy}
                label="Anteprima CSV UTF-8"
                description={columns.join(" · ")}
                accept=".csv"
                onChange={async (file) => {
                  setRows([]);
                  setAudit(undefined);
                  setMessage("");
                  if (!file) return;
                  if (file.size > 262144) {
                    setMessage("Il CSV supera 256 KiB.");
                    return;
                  }
                  setBusy(true);
                  try {
                    setRows(
                      preview(
                        new TextDecoder("utf-8", { fatal: true }).decode(
                          await file.arrayBuffer(),
                        ),
                        people,
                      ),
                    );
                  } catch (e) {
                    setMessage(e instanceof TypeError ? "Il file deve essere in UTF-8." : e instanceof Error ? e.message : "CSV non valido");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
              {rows.length > 0 && (
                <>
                  <p>{rows.filter(row => !row.error).length} righe valide · {rows.filter(row => row.error).length} righe non valide</p>
                  <div style={{ maxHeight: 280, overflow: "auto" }}>
                    {rows.map(({ row, error, warning, line }) => (
                      <p key={line}>
                        {line} · {name(row)} · <em className={styles.greeting}>{row.greeting}</em>
                        {row.group && ` · ${row.group}`} · Referente {row.delegate ? "Sì" : "No"}{" "}
                        · Pernottamento {row.overnight_stay ? "Sì" : "No"}{" "}
                        {(error || warning) && <strong> · {error || warning}</strong>}
                      </p>
                    ))}
                  </div>
                  <Button
                    disabled={busy || rows.some((r) => r.error)}
                    onClick={() => save({ csv: true, rows: rows.map((r) => r.row) }, true)}
                  >
                    Conferma importazione ({rows.length})
                  </Button>
                  <Button variant="light" disabled={busy || rows.some(row => row.error)} onClick={runAudit}>
                    Verifica link del CSV
                  </Button>
                  {auditProgress !== null && (
                    <>
                      <p role="status">{auditProgress} di {rows.length} righe elaborate</p>
                      <Button variant="subtle" onClick={() => auditController.current?.abort()}>Interrompi audit</Button>
                    </>
                  )}
                  {audit && (
                    <div role="status">
                      <p><strong>{audit.issues.length ? "NO-GO" : "GO"}</strong> · {audit.guests}/{audit.expected} anagrafiche · {audit.tokens} token univoci · {audit.checked} link verificati · {audit.issues.length} anomalie</p>
                      {audit.issues.length > 0 && <ul>
                        {audit.issues.map(({ line, reason }) => <li key={line}>Riga {line} · {reason}</li>)}
                      </ul>}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </Stack>
      </Drawer>
    </div>
  );
}
