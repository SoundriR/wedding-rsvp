import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@spiel-wedding/database/adminSession";
import { createClient } from "@spiel-wedding/database/server";
import { getSameOrigin } from "@spiel-wedding/util/requestOrigin";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ admin: Boolean(await getAdminClient()) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: NextRequest) {
  if (!getSameOrigin(request)) return new Response(null, { status: 403 });
  const { error } = await (await createClient()).auth.signOut({ scope: "local" });
  return new Response(null, { status: error ? 500 : 204 });
}
