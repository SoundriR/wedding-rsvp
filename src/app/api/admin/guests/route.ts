import { valid, Entry } from "@spiel-wedding/util/weddingGuests";
import { newArchive } from "@spiel-wedding/database/rsvpService";
import { getAdminClient } from "@spiel-wedding/database/adminSession";
import { getGuestRsvpLinks, persistGuestRsvpToken } from "@spiel-wedding/database/rsvpService";
import { NextRequest, NextResponse } from "next/server";
import { getSameOrigin } from "@spiel-wedding/util/requestOrigin";
import { guestGreeting, invitationUrl } from "@spiel-wedding/util/invitation";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const privateHeaders = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

async function issueLink(supabase: NonNullable<Awaited<ReturnType<typeof getAdminClient>>>, guestId: string, origin: string) {
  const { data: token, error } = await supabase.rpc("issue_guest_rsvp_token", {
    p_guest_id: guestId,
    p_expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
  });
  if (error || typeof token !== "string") throw new Error("Unable to issue RSVP token");
  await persistGuestRsvpToken(guestId, token);
  return invitationUrl(origin, token);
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
  let body: { resetGuestId?: unknown; revision?: number; rows?: unknown; csv?: unknown; guestId?: unknown; deactivateGuestId?: unknown; edit?: unknown };
  try { const raw = await request.text(); if (raw.length > 262144) return NextResponse.json({ error: "Importazione troppo grande." }, { status: 413 }); body = JSON.parse(raw); } catch { return NextResponse.json({ error: "JSON non valido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "JSON non valido." }, { status: 400 });

  if ("resetGuestId" in body) {
    const { resetGuestId, revision } = body;
    if (Object.keys(body).length !== 2 || typeof resetGuestId !== "string" ||
        !UUID_PATTERN.test(resetGuestId) || typeof revision !== "number" ||
        !Number.isSafeInteger(revision) || revision < 0) {
      return NextResponse.json({ error: "Reset non valido." }, { status: 400 });
    }
    const { data, error } = await supabase.rpc("reset_wedding_rsvp" as never, {
      p_guest_id: resetGuestId, p_revision: revision,
    } as never);
    if (error) return NextResponse.json({ error: "Reset non riuscito. Riprova." }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Risposta cambiata. Ricarica la scheda." }, { status: 409 });
    return NextResponse.json({ success: true }, { headers: privateHeaders });
  }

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

  const rows = body.edit ? [body.edit] : body.rows;
  const csv = body.csv === true && !body.edit;
  if (!Array.isArray(rows) || !rows.length || rows.length>1000 || !rows.every(valid))
    return NextResponse.json({error:"Controlla i campi obbligatori, il referente e il pernottamento."},{status:400});
  const payload = rows.map((row: Entry & {guestId?:string;resolve?:string;revision?:number})=>{
    const {firstName,lastName,greeting,group,delegate}=row;
    const entry={firstName:firstName.trim(),lastName:lastName?.trim()||null,greeting:guestGreeting(greeting),group:group.trim(),delegate,overnight_stay:csv ? row.overnight_stay ?? false : row.overnight_stay};
    return body.edit ? {...entry,guestId:row.guestId,resolve:row.resolve,revision:row.revision} : {...entry,...newArchive()};
  });
  if(body.edit && !UUID_PATTERN.test((body.edit as {guestId:string}).guestId))
    return NextResponse.json({error:"ID non valido"},{status:400});
  const { data, error } = csv
    ? await supabase.rpc("import_wedding_guests", { p_rows: payload })
    : await supabase.rpc("manage_wedding", { p_rows: payload });
  if (error || !data) return NextResponse.json({ error: "Nessuna modifica. Controlla righe duplicate e referenti, poi ricarica." }, { status: 409 });
  return NextResponse.json({ success: true, ...(csv && { alreadyImported: data === "already_imported" }) }, { headers: privateHeaders });
}
