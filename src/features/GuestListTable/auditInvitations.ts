import { invitationUrl, RSVP_TOKEN_PATTERN } from "@spiel-wedding/util/invitation";
import { CsvRow, Guest, guestEntryKey, guestName } from "@spiel-wedding/util/weddingGuests";

type Link = { guest_id: string; token: string };
export type AuditReport = {
  expected: number;
  guests: number;
  tokens: number;
  checked: number;
  issues: { line: number; reason: string }[];
};

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    function cancel() {
      window.clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

async function inspectPage(url: string, guest: Guest, scope: Guest[], signal: AbortSignal) {
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.title = "Verifica invito";
  frame.referrerPolicy = "no-referrer";
  frame.src = url;
  document.body.append(frame);
  try {
    const deadline = Date.now() + 20_000;
    do {
      await pause(150, signal);
      const page = frame.contentDocument;
      const rsvp = page?.querySelector("#rsvp");
      if (page && rsvp) {
        const failures: string[] = [];
        const greeting = page.querySelector("[data-invitation-greeting]")?.textContent;
        if (greeting?.replace(/\r\n?/g, "\n") !== guest.greeting.replace(/\r\n?/g, "\n")) failures.push("saluto");
        if (Boolean(page.querySelector("#overnight-title")) !== guest.overnight_stay) failures.push("pernottamento");
        if (page.querySelector("#wedding-gift, #rsvp a[href='/matrimonio.ics'], #rsvp a[href*='calendar.google.com']")) {
          failures.push("regalo o calendario visibile");
        }
        const forms = Array.from(rsvp.querySelectorAll("fieldset"));
        if (forms.length !== scope.length || scope.some(person => !forms.some(form =>
          form.querySelector("legend")?.textContent === guestName(person) + (person === guest ? " · tu" : "") &&
          Array.from(form.querySelectorAll<HTMLInputElement>("input[type=radio]")).filter(input => input.name === person.guest_id && !input.disabled && !input.checked).length === 2
        ))) failures.push("modulo RSVP, identità o delega");
        return failures.join(", ");
      }
      if (page?.querySelector("main [role=alert], #inizio [role=status]")) break;
    } while (Date.now() < deadline);
    return "invito non raggiungibile o contenuto personalizzato assente";
  } finally {
    frame.remove();
  }
}

export async function auditInvitations(
  rows: CsvRow[], guests: Guest[], links: Link[], origin: string, signal: AbortSignal,
  progress: (processed: number) => void,
): Promise<AuditReport> {
  const report: AuditReport = { expected: rows.length, guests: 0, tokens: 0, checked: 0, issues: [] };
  const active = guests.filter(guest => guest.is_active);
  let lastRead = 0;
  for (let index = 0; index < rows.length; index++) {
    const item = rows[index];
    signal.throwIfAborted();
    const candidates = active.filter(guest => guestEntryKey(guest) === guestEntryKey(item.row));
    const [guest] = candidates;
    if (candidates.length !== 1) {
      report.issues.push({ line: item.line, reason: "Anagrafica assente, diversa o non univoca" });
      progress(index + 1);
      continue;
    }
    report.guests++;
    const credentials = links.filter(link => link.guest_id === guest.guest_id);
    const token = credentials[0]?.token;
    if (!token || !RSVP_TOKEN_PATTERN.test(token) || credentials.length !== 1 ||
        links.filter(link => link.token.toLowerCase() === token.toLowerCase()).length !== 1) {
      report.issues.push({ line: item.line, reason: "Token mancante, non valido o duplicato" });
      progress(index + 1);
      continue;
    }
    report.tokens++;
    if (guest.status !== "No Response" || guest.revision !== 0 || guest.review) {
      report.issues.push({ line: item.line, reason: "Stato RSVP diverso da quello iniziale" });
    } else {
      // The public RSVP endpoint permits 30 reads per minute per IP.
      await pause(Math.max(0, lastRead + 2500 - Date.now()), signal);
      lastRead = Date.now();
      const scope = guest.delegate
        ? active.filter(person => person.group.trim().toLowerCase() === guest.group.trim().toLowerCase())
        : [guest];
      const failures = await inspectPage(invitationUrl(origin, token), guest, scope, signal);
      if (failures) report.issues.push({ line: item.line, reason: failures });
      else report.checked++;
    }
    progress(index + 1);
  }
  return report;
}
