import { NextRequest, NextResponse } from "next/server";
import { consumeRsvpRateLimit, readRsvpGroup, readRsvpGuest, submitGuestRsvp, submitRsvp } from "@spiel-wedding/database/rsvpService";
import { RsvpResponse, SubmitRsvpPayload, TokenRsvpGroup, TokenRsvpIndividual } from "@spiel-wedding/types/Guest";
import { weddingContent } from "@spiel-wedding/config/wedding-content";

const TOKEN_PATTERN = /^[a-f0-9]{64}$/i;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const invalidInvitation = () => NextResponse.json({ error: "Invito non valido o non più disponibile." }, { status: 404 });
const getClientIp = (request: NextRequest) =>
  request.ip ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip") ?? "unknown";

const sanitizeRsvpGroup = (value: unknown): TokenRsvpGroup | null => {
  if (!value || typeof value !== "object") return null;
  const result = value as Record<string, unknown>;
  const rawGroup = result.group as Record<string, unknown> | null;
  if (!Array.isArray(result.guests) || !Array.isArray(result.events)) return null;

  const guests = result.guests.map((rawGuest) => {
    const guest = rawGuest as Record<string, unknown>;
    const eventResponses = Array.isArray(guest.event_responses) ? guest.event_responses : [];
    return {
      guest_id: String(guest.guest_id ?? ""),
      firstName: typeof guest.firstName === "string" ? guest.firstName : null,
      lastName: typeof guest.lastName === "string" ? guest.lastName : null,
      nameUnknown: guest.nameUnknown === true,
      relationshipType: typeof guest.relationshipType === "string" ? guest.relationshipType as TokenRsvpGroup["guests"][number]["relationshipType"] : null,
      event_responses: eventResponses.map((rawResponse) => {
        const response = rawResponse as Record<string, unknown>;
        return {
          eventId: String(response.eventId ?? ""),
          rsvp: response.rsvp as RsvpResponse,
        };
      }),
    };
  });

  const associatedEventIds = new Set(guests.flatMap((guest) => guest.event_responses.map((response) => response.eventId)));
  const events = result.events
    .map((rawEvent) => rawEvent as Record<string, unknown>)
    .filter((event) => typeof event.event_id === "string" && associatedEventIds.has(event.event_id))
    .map((event) => ({
      event_id: String(event.event_id),
      title: typeof event.title === "string" ? event.title : null,
      date: typeof event.date === "string" ? event.date : null,
      time: typeof event.time === "string" ? event.time : null,
      location: typeof event.location === "string" ? event.location : null,
      emoji: typeof event.emoji === "string" ? event.emoji : null,
    }));

  if (!UUID_PATTERN.test(String(rawGroup?.group_id ?? "")) || guests.length === 0) return null;
  if (guests.some((guest) => !UUID_PATTERN.test(guest.guest_id))) return null;
  return {
    guests,
    events,
    dietaryRestrictions: typeof rawGroup?.dietaryRestrictions === "string" ? rawGroup.dietaryRestrictions : null,
  };
};

export async function GET(request: NextRequest, context: { params: { token: string } }) {
  const token = context.params.token;
  if (!TOKEN_PATTERN.test(token)) return invalidInvitation();
  try {
    if (!(await consumeRsvpRateLimit(token, getClientIp(request), "read"))) {
      return NextResponse.json({ error: "Troppe richieste. Riprova tra un minuto." }, { status: 429 });
    }
    const individual = await readRsvpGuest(token);
    if (individual && typeof individual === "object") {
      const value = individual as Record<string, any>;
      const guest = value.guest;
      if (guest && UUID_PATTERN.test(String(guest.guest_id))) {
        const events = Array.isArray(value.events) ? value.events
          .filter((event: Record<string, unknown>) => typeof event.event_id === "string" && UUID_PATTERN.test(event.event_id))
          .map((event: Record<string, unknown>) => ({
            event_id: event.event_id as string,
            title: typeof event.title === "string" ? event.title : null,
            date: typeof event.date === "string" ? event.date : null,
            time: typeof event.time === "string" ? event.time : null,
            location: typeof event.location === "string" ? event.location : null,
            emoji: typeof event.emoji === "string" ? event.emoji : null,
            rsvp: isRsvp(event.rsvp) ? event.rsvp : RsvpResponse.NO_RESPONSE,
          })) : [];
        const invitation: TokenRsvpIndividual = {
          guest: { guest_id: guest.guest_id, firstName: typeof guest.firstName === "string" ? guest.firstName : null, lastName: typeof guest.lastName === "string" ? guest.lastName : null, nameUnknown: guest.nameUnknown === true },
          events,
          event_responses: events.map((event) => ({ eventId: event.event_id, rsvp: event.rsvp })),
          dietaryRestrictions: typeof value.dietaryRestrictions === "string" ? value.dietaryRestrictions : null,
        };
        return NextResponse.json(invitation, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
      }
    }
    const invitation = sanitizeRsvpGroup(await readRsvpGroup(token));
    if (!invitation) return invalidInvitation();
    return NextResponse.json(invitation, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch {
    return NextResponse.json({ error: "Impossibile caricare l'invito. Riprova più tardi." }, { status: 503 });
  }
}

const isRsvp = (value: unknown): value is RsvpResponse =>
  value === RsvpResponse.NO_RESPONSE || value === RsvpResponse.ACCEPTED || value === RsvpResponse.DECLINED;

export async function POST(request: NextRequest, context: { params: { token: string } }) {
  const token = context.params.token;
  if (!TOKEN_PATTERN.test(token)) return invalidInvitation();
  // The deadline is end-of-day in Italy (CEST), represented as the next midnight.
  if (Date.now() >= new Date(weddingContent.rsvp.deadlineIso).getTime()) {
    return NextResponse.json({ error: `Le conferme RSVP si sono chiuse il ${weddingContent.rsvp.deadlineLabel}. Per modifiche, contatta Roberto o Sara.` }, { status: 403 });
  }
  try {
    if (!(await consumeRsvpRateLimit(token, getClientIp(request), "submit"))) {
      return NextResponse.json({ error: "Troppe richieste. Riprova tra un minuto." }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "Servizio momentaneamente non disponibile." }, { status: 503 });
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_288) return NextResponse.json({ error: "Richiesta troppo grande." }, { status: 413 });

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 12_288) return NextResponse.json({ error: "Richiesta troppo grande." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
  }

  const guests = (body as { guests?: unknown } | null)?.guests;
  const individualBody = body as { event_responses?: unknown; dietaryRestrictions?: unknown } | null;
  if (individualBody && Array.isArray(individualBody.event_responses)) {
    const responses = individualBody.event_responses;
    if (responses.length === 0 || responses.length > 30 || (individualBody.dietaryRestrictions !== undefined && (typeof individualBody.dietaryRestrictions !== "string" || individualBody.dietaryRestrictions.length > 2000))) {
      return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
    }
    const seen = new Set<string>();
    for (const raw of responses) {
      if (!raw || typeof raw !== "object") return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
      const response = raw as Record<string, unknown>;
      if (typeof response.eventId !== "string" || !UUID_PATTERN.test(response.eventId) || seen.has(response.eventId) || !isRsvp(response.rsvp)) return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
      seen.add(response.eventId);
    }
    try {
      const data = await submitGuestRsvp(token, { event_responses: responses, ...(typeof individualBody.dietaryRestrictions === "string" ? { dietaryRestrictions: individualBody.dietaryRestrictions.trim() } : {}) });
      if (!data) return invalidInvitation();
      return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
    } catch { return invalidInvitation(); }
  }
  if (!Array.isArray(guests) || guests.length === 0 || guests.length > 40) {
    return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
  }
  const rawRestrictions = (body as { dietaryRestrictions?: unknown }).dietaryRestrictions;
  if (rawRestrictions !== undefined && (typeof rawRestrictions !== "string" || rawRestrictions.length > 2000)) {
    return NextResponse.json({ error: "La nota alimentare è troppo lunga o non valida." }, { status: 400 });
  }
  const seenGuests = new Set<string>();
  const normalizedGuests: SubmitRsvpPayload["guests"] = [];
  for (const guest of guests) {
    if (!guest || typeof guest !== "object") return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
    const guestId = (guest as Record<string, unknown>).guest_id;
    const responses = (guest as Record<string, unknown>).event_responses;
    if (typeof guestId !== "string" || !UUID_PATTERN.test(guestId) || seenGuests.has(guestId) || !Array.isArray(responses) || responses.length > 30) {
      return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
    }
    seenGuests.add(guestId);
    const seenEvents = new Set<string>();
    const normalizedResponses = [];
    for (const rawResponse of responses) {
      if (!rawResponse || typeof rawResponse !== "object") return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
      const response = rawResponse as Record<string, unknown>;
      if (typeof response.eventId !== "string" || !UUID_PATTERN.test(response.eventId) || seenEvents.has(response.eventId) || !isRsvp(response.rsvp)) {
        return NextResponse.json({ error: "Dati RSVP non validi." }, { status: 400 });
      }
      seenEvents.add(response.eventId);
      normalizedResponses.push({ eventId: response.eventId, rsvp: response.rsvp });
    }
    normalizedGuests.push({ guest_id: guestId, event_responses: normalizedResponses });
  }

  try {
    const saved = await submitRsvp(token, {
      guests: normalizedGuests,
      ...(typeof rawRestrictions === "string" ? { dietaryRestrictions: rawRestrictions.trim() } : {}),
    });
    if (!saved) return invalidInvitation();
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Impossibile salvare la risposta. Verifica l'invito e riprova." }, { status: 400 });
  }
}
