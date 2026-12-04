import { createClient } from "@spiel-wedding/database/server";
import { NextRequest, NextResponse } from "next/server";

const requireAdmin = async () => {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.app_metadata?.role !== "admin") return null;
  return supabase;
};

export async function GET() {
  const supabase = await requireAdmin();
  if (!supabase) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  const { data, error } = await supabase.rpc("list_rsvp_token_statuses");
  if (error) return NextResponse.json({ error: "Impossibile leggere lo stato degli inviti." }, { status: 500 });
  return NextResponse.json({ statuses: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try { validOrigin = !!origin && new URL(origin).origin === request.nextUrl.origin; } catch { validOrigin = false; }
  if (!validOrigin) {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 403 });
  }
  const supabase = await requireAdmin();
  if (!supabase) return NextResponse.json({ error: "Non autorizzato." }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > 1024) {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 413 });
  }
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 1024) return NextResponse.json({ error: "Richiesta non valida." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
  }
  const input = body as { groupId?: unknown; expiresAt?: unknown };
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (typeof input?.groupId !== "string" || !uuidPattern.test(input.groupId) || typeof input.expiresAt !== "string") {
    return NextResponse.json({ error: "Gruppo o scadenza non validi." }, { status: 400 });
  }
  const expiry = new Date(input.expiresAt);
  const now = Date.now();
  if (!Number.isFinite(expiry.getTime()) || expiry.getTime() <= now || expiry.getTime() > now + 366 * 24 * 60 * 60 * 1000) {
    return NextResponse.json({ error: "La scadenza deve essere entro i prossimi 12 mesi." }, { status: 400 });
  }

  const { data: token, error } = await supabase.rpc("issue_rsvp_token", {
    p_group_id: input.groupId,
    p_expires_at: expiry.toISOString(),
  });
  if (error || !token) return NextResponse.json({ error: "Impossibile generare il link. Verifica il gruppo e i permessi admin." }, { status: 400 });
  // The token is returned once and intentionally omitted from server logs.
  return NextResponse.json({ token }, { headers: { "Cache-Control": "no-store" } });
}
