import { getAdminClient } from "@spiel-wedding/database/adminSession";
import { getGuestRsvpLinks, persistGuestRsvpToken } from "@spiel-wedding/database/rsvpService";
import { NextRequest, NextResponse } from "next/server";
import { getSameOrigin } from "@spiel-wedding/util/requestOrigin";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const privateHeaders = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

async function issueLink(supabase: NonNullable<Awaited<ReturnType<typeof getAdminClient>>>, guestId: string, origin: string) {
  const { data: token, error } = await supabase.rpc("issue_guest_rsvp_token", {
    p_guest_id: guestId,
    p_expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
  });
  if (error || typeof token !== "string") throw new Error("Unable to issue RSVP token");
  await persistGuestRsvpToken(guestId, token);
  return `${origin}/invite/${token}`;
}
export async function GET() {
  const supabase = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { data, error } = await supabase.rpc("list_guest_rsvp_statuses" as never);
  if (error) return NextResponse.json({ error: "Impossibile leggere gli invitati." }, { status: 500 });
  try {
    return NextResponse.json({ guests: data ?? [], links: await getGuestRsvpLinks() }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ guests: data ?? [], links: [], archiveUnavailable: true }, { headers: privateHeaders });
  }
}

export async function POST(request: NextRequest) {
  const origin = getSameOrigin(request);
  if (!origin) return NextResponse.json({ error: "Richiesta non valida." }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 262144) return NextResponse.json({ error: "Importazione troppo grande." }, { status: 413 });
  const supabase = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  let body: { rows?: unknown; guestId?: unknown; deactivateGuestId?: unknown; edit?: unknown };
  try { const raw = await request.text(); if (raw.length > 262144) return NextResponse.json({ error: "Importazione troppo grande." }, { status: 413 }); body = JSON.parse(raw); } catch { return NextResponse.json({ error: "JSON non valido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "JSON non valido." }, { status: 400 });

  if (typeof body.guestId === "string") {
    if (!UUID_PATTERN.test(body.guestId)) return NextResponse.json({ error: "Invitato non valido." }, { status: 400 });
    try {
      return NextResponse.json({ link: await issueLink(supabase, body.guestId, origin) }, { headers: privateHeaders });
    } catch {
      return NextResponse.json({ error: "Impossibile generare e archiviare il link. Riprova dalla lista invitati." }, { status: 502, headers: privateHeaders });
    }
  }

  if (typeof body.deactivateGuestId === "string") {
    if (!UUID_PATTERN.test(body.deactivateGuestId)) return NextResponse.json({ error: "Invitato non valido." }, { status: 400 });
    const { data, error } = await supabase.rpc("admin_deactivate_guest" as never, { p_guest_id: body.deactivateGuestId } as never);
    if (error || !data) return NextResponse.json({ error: "Impossibile disattivare l'invitato." }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.edit && typeof body.edit === "object") {
    const input = body.edit as Record<string, unknown>;
    if (typeof input.guestId !== "string" || !UUID_PATTERN.test(input.guestId) || typeof input.firstName !== "string" || typeof input.lastName !== "string" || typeof input.group !== "string") return NextResponse.json({ error: "Dati invitato non validi." }, { status: 400 });
    const { data, error } = await supabase.rpc("admin_update_guest" as never, { p_guest_id: input.guestId, p_first_name: input.firstName, p_last_name: input.lastName, p_group: input.group } as never);
    if (error || !data) return NextResponse.json({ error: "Modifica invitato non riuscita." }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (!Array.isArray(body.rows) || body.rows.length < 1 || body.rows.length > 1000) return NextResponse.json({ error: "La lista deve contenere da 1 a 1000 righe." }, { status: 400 });
  const rows = body.rows as Array<Record<string, unknown>>;
  if (rows.some((row) => !row || typeof row.firstName !== "string" || typeof row.lastName !== "string" || row.firstName.trim().length > 100 || row.lastName.trim().length > 100 || (row.group !== undefined && typeof row.group !== "string"))) {
    return NextResponse.json({ error: "Ogni riga richiede nome e cognome validi." }, { status: 400 });
  }
  const normalized = rows.map((row) => ({ firstName: (row.firstName as string).trim(), lastName: (row.lastName as string).trim(), group: typeof row.group === "string" ? row.group.trim() : "" }));
  if (normalized.some((row) => !row.firstName || !row.lastName)) return NextResponse.json({ error: "Nome e cognome sono obbligatori." }, { status: 400 });
  const { data, error } = await supabase.rpc("admin_import_guests" as never, { p_rows: normalized } as never);
  if (error) return NextResponse.json({ error: "Importazione non riuscita." }, { status: 400 });
  const result = data as { guests?: Array<{ guest_id: string; firstName: string; lastName: string }> } | null;
  const links: Array<{ guestId: string; name: string; url: string }> = [];
  const missingLinks: Array<{ guestId: string; name: string }> = [];
  for (const guest of result?.guests ?? []) {
    const identity = { guestId: guest.guest_id, name: `${guest.firstName} ${guest.lastName}` };
    try {
      links.push({ ...identity, url: await issueLink(supabase, guest.guest_id, origin) });
    } catch {
      missingLinks.push(identity);
    }
  }
  return NextResponse.json({ result: data, links, missingLinks }, {
    status: missingLinks.length ? 207 : 200,
    headers: privateHeaders,
  });
}
