import { createClient } from "@spiel-wedding/database/server";
import { getGuestRsvpLinks, persistGuestRsvpToken } from "@spiel-wedding/database/rsvpService";
import { NextRequest, NextResponse } from "next/server";

const adminClient = async () => {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return !error && user?.app_metadata?.role === "admin" ? supabase : null;
};
const sameOrigin = (request: NextRequest) => {
  try { return new URL(request.headers.get("origin") ?? "").origin === request.nextUrl.origin; } catch { return false; }
};

export async function GET() {
  const supabase = await adminClient();
  if (!supabase) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { data, error } = await supabase.rpc("list_guest_rsvp_statuses" as never);
  if (error) return NextResponse.json({ error: "Impossibile leggere gli invitati." }, { status: 500 });
  const links = await getGuestRsvpLinks();
  return NextResponse.json({ guests: data ?? [], links }, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Richiesta non valida." }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 262144) return NextResponse.json({ error: "Importazione troppo grande." }, { status: 413 });
  const supabase = await adminClient();
  if (!supabase) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  let body: { rows?: unknown; guestId?: unknown; deactivateGuestId?: unknown; edit?: unknown };
  try { const raw = await request.text(); if (raw.length > 262144) return NextResponse.json({ error: "Importazione troppo grande." }, { status: 413 }); body = JSON.parse(raw); } catch { return NextResponse.json({ error: "JSON non valido." }, { status: 400 }); }

  if (typeof body.guestId === "string") {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuid.test(body.guestId)) return NextResponse.json({ error: "Invitato non valido." }, { status: 400 });
    const { data: token, error } = await supabase.rpc("issue_guest_rsvp_token" as never, { p_guest_id: body.guestId, p_expires_at: new Date(Date.now() + 365 * 86400000).toISOString() } as never);
    if (error || !token) return NextResponse.json({ error: "Impossibile generare il link." }, { status: 400 });
    await persistGuestRsvpToken(body.guestId, token as string);
    return NextResponse.json({ link: `${request.nextUrl.origin}/invite/${token}` }, { headers: { "Cache-Control": "no-store" } });
  }

  if (typeof body.deactivateGuestId === "string") {
    const { data, error } = await supabase.rpc("admin_deactivate_guest" as never, { p_guest_id: body.deactivateGuestId } as never);
    if (error || !data) return NextResponse.json({ error: "Impossibile disattivare l'invitato." }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (body.edit && typeof body.edit === "object") {
    const input = body.edit as Record<string, unknown>;
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (typeof input.guestId !== "string" || !uuid.test(input.guestId) || typeof input.firstName !== "string" || typeof input.lastName !== "string" || typeof input.group !== "string") return NextResponse.json({ error: "Dati invitato non validi." }, { status: 400 });
    const { data, error } = await supabase.rpc("admin_update_guest" as never, { p_guest_id: input.guestId, p_first_name: input.firstName, p_last_name: input.lastName, p_group: input.group } as never);
    if (error || !data) return NextResponse.json({ error: "Modifica invitato non riuscita." }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (!Array.isArray(body.rows) || body.rows.length < 1 || body.rows.length > 1000) return NextResponse.json({ error: "La lista deve contenere da 1 a 1000 righe." }, { status: 400 });
  const rows = body.rows as Array<Record<string, unknown>>;
  if (rows.some((row) => typeof row.firstName !== "string" || typeof row.lastName !== "string" || row.firstName.trim().length > 100 || row.lastName.trim().length > 100 || (row.group !== undefined && typeof row.group !== "string"))) {
    return NextResponse.json({ error: "Ogni riga richiede nome e cognome validi." }, { status: 400 });
  }
  const normalized = rows.map((row) => ({ firstName: (row.firstName as string).trim(), lastName: (row.lastName as string).trim(), group: typeof row.group === "string" ? row.group.trim() : "" }));
  if (normalized.some((row) => !row.firstName || !row.lastName)) return NextResponse.json({ error: "Nome e cognome sono obbligatori." }, { status: 400 });
  const { data, error } = await supabase.rpc("admin_import_guests" as never, { p_rows: normalized } as never);
  if (error) return NextResponse.json({ error: "Importazione non riuscita." }, { status: 400 });
  const result = data as { guests?: Array<{ guest_id: string; firstName: string; lastName: string }> } | null;
  const links: Array<{ name: string; url: string }> = [];
  for (const guest of result?.guests ?? []) {
    const { data: token, error: tokenError } = await supabase.rpc("issue_guest_rsvp_token" as never, { p_guest_id: guest.guest_id, p_expires_at: new Date(Date.now() + 365 * 86400000).toISOString() } as never);
    if (!tokenError && token) {
      await persistGuestRsvpToken(guest.guest_id, token as string);
      links.push({ name: `${guest.firstName} ${guest.lastName}`, url: `${request.nextUrl.origin}/invite/${token}` });
    }
  }
  return NextResponse.json({ result: data, links }, { headers: { "Cache-Control": "no-store" } });
}
