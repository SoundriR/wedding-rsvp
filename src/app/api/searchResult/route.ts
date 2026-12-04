import { NextResponse } from "next/server";

// Name-based guest lookup has been retired. Invitations use personal tokens.
export async function GET() {
  return NextResponse.json({ error: "La ricerca RSVP per nome non è disponibile." }, { status: 410 });
}
