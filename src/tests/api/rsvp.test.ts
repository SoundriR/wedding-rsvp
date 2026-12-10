import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const service = vi.hoisted(() => ({
  consumeRsvpRateLimit: vi.fn(),
  readRsvpGroup: vi.fn(),
  readRsvpGuest: vi.fn(),
  submitGuestRsvp: vi.fn(),
  submitRsvp: vi.fn(),
}));

vi.mock("@spiel-wedding/database/rsvpService", () => service);

import { GET, POST } from "@spiel-wedding/app/api/rsvp/[token]/route";

const token = "a".repeat(64);
const groupId = "11111111-1111-4111-8111-111111111111";
const guestId = "22222222-2222-4222-8222-222222222222";
const secondGuestId = "77777777-7777-4777-8777-777777777777";
const eventId = "33333333-3333-4333-8333-333333333333";
const secondEventId = "88888888-8888-4888-8888-888888888888";
const invitation = {
  group: { group_id: groupId, email: "private@example.test", address1: "Private address", dietaryRestrictions: "Vegetariano" },
  guests: [{
    guest_id: guestId,
    firstName: "Sara",
    lastName: "Example",
    nameUnknown: false,
    relationshipType: "Primary",
    event_responses: [{ response_id: "44444444-4444-4444-8444-444444444444", eventId, guestId, rsvp: "No Response" }],
  }, {
    guest_id: secondGuestId,
    firstName: "Roberto",
    lastName: "Example",
    nameUnknown: false,
    relationshipType: "Partner",
    event_responses: [{ response_id: "99999999-9999-4999-8999-999999999999", eventId: secondEventId, guestId: secondGuestId, rsvp: "Accepted" }],
  }],
  events: [
    { event_id: eventId, title: "Ceremony" },
    { event_id: secondEventId, title: "Reception" },
    { event_id: "55555555-5555-4555-8555-555555555555", title: "Unassociated" },
  ],
};

describe("public RSVP API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    service.consumeRsvpRateLimit.mockResolvedValue(true);
    service.readRsvpGroup.mockResolvedValue(invitation);
    service.readRsvpGuest.mockResolvedValue(null);
    service.submitRsvp.mockResolvedValue(true);
    service.submitGuestRsvp.mockResolvedValue(true);
  });

  it("loads only the token group and associated event data", async () => {
    const response = await GET(new NextRequest(`https://wedding.test/api/rsvp/${token}`), { params: { token } });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.group_id).toBeUndefined();
    expect(body.guests).toHaveLength(2);
    expect(body.guests.map((guest: { firstName: string }) => guest.firstName)).toEqual(["Sara", "Roberto"]);
    expect(body.events.map((event: { title: string }) => event.title)).toEqual(["Ceremony", "Reception"]);
    expect(body.dietaryRestrictions).toBe("Vegetariano");
    expect(JSON.stringify(body)).not.toContain("private@example.test");
    expect(JSON.stringify(body)).not.toContain("Private address");
  });

  it("loads an individual invitation without returning another guest's data", async () => {
    service.readRsvpGuest.mockResolvedValue({
      guest: { guest_id: guestId, firstName: "Giulia", lastName: "Example", nameUnknown: false },
      events: [{ event_id: eventId, title: "Ceremony", rsvp: "Accepted" }],
      dietaryRestrictions: "Vegetariana",
    });
    const response = await GET(new NextRequest(`https://wedding.test/api/rsvp/${token}`), { params: { token } });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.guest.firstName).toBe("Giulia");
    expect(body.events).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain("Roberto");
    expect(service.readRsvpGroup).not.toHaveBeenCalled();
  });

  it("saves an individual RSVP without accepting browser supplied guest IDs", async () => {
    const request = new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ event_responses: [{ eventId, rsvp: "Accepted" }], dietaryRestrictions: "Vegetariana", guest_id: secondGuestId }),
    });
    const response = await POST(request, { params: { token } });
    expect(response.status).toBe(200);
    expect(service.submitGuestRsvp).toHaveBeenCalledWith(token, {
      event_responses: [{ eventId, rsvp: "Accepted" }], dietaryRestrictions: "Vegetariana",
    });
    expect(service.submitRsvp).not.toHaveBeenCalled();
  });

  it.each(["invalid", "expired", "revoked"])("returns the same generic response for %s tokens", async (kind) => {
    if (kind === "invalid") service.readRsvpGroup.mockResolvedValue(null);
    if (kind === "expired") service.readRsvpGroup.mockResolvedValue(null);
    if (kind === "revoked") service.readRsvpGroup.mockResolvedValue(null);
    const response = await GET(new NextRequest(`https://wedding.test/api/rsvp/${token}`), { params: { token } });
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Invito non valido o non più disponibile." });
  });

  it("rejects malformed tokens before calling Supabase", async () => {
    const response = await GET(new NextRequest("https://wedding.test/api/rsvp/not-a-token"), { params: { token: "not-a-token" } });
    expect(response.status).toBe(404);
    expect(service.readRsvpGroup).not.toHaveBeenCalled();
  });

  it("rejects a syntactically valid token whose value was altered", async () => {
    service.readRsvpGroup.mockResolvedValue(null);
    const alteredToken = `${token.slice(0, -1)}b`;
    const response = await GET(
      new NextRequest(`https://wedding.test/api/rsvp/${alteredToken}`),
      { params: { token: alteredToken } }
    );
    expect(response.status).toBe(404);
    expect(service.readRsvpGroup).toHaveBeenCalledWith(alteredToken);
    expect(await response.json()).toEqual({ error: "Invito non valido o non più disponibile." });
  });

  it("blocks requests when the persistent rate limiter refuses them", async () => {
    service.consumeRsvpRateLimit.mockResolvedValue(false);
    const response = await GET(new NextRequest(`https://wedding.test/api/rsvp/${token}`), { params: { token } });
    expect(response.status).toBe(429);
    expect(service.readRsvpGroup).not.toHaveBeenCalled();
  });

  it("submits only existing guest and event response identifiers", async () => {
    const request = new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        dietaryRestrictions: "Senza glutine",
        guests: [
          { guest_id: guestId, firstName: "Injected", event_responses: [{ eventId, rsvp: "Accepted" }] },
          { guest_id: secondGuestId, event_responses: [{ eventId: secondEventId, rsvp: "Declined" }] },
        ],
      }),
    });
    const response = await POST(request, { params: { token } });
    expect(response.status).toBe(200);
    expect(service.submitRsvp).toHaveBeenCalledWith(token, {
      dietaryRestrictions: "Senza glutine",
      guests: [
        { guest_id: guestId, event_responses: [{ eventId, rsvp: "Accepted" }] },
        { guest_id: secondGuestId, event_responses: [{ eventId: secondEventId, rsvp: "Declined" }] },
      ],
    });
  });

  it("does not report success when the token is no longer accepted at save time", async () => {
    service.submitRsvp.mockResolvedValue(false);
    const request = new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST", body: JSON.stringify({ guests: [{ guest_id: guestId, event_responses: [] }] }),
    });
    const response = await POST(request, { params: { token } });
    expect(response.status).toBe(404);
  });

  it("closes RSVP submissions at the end of 30 April 2027", async () => {
    const request = new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST",
      body: JSON.stringify({ guests: [{ guest_id: guestId, event_responses: [] }] }),
    });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-05-01T00:00:00+02:00"));
    try {
      const response = await POST(request, { params: { token } });
      expect(response.status).toBe(403);
      expect(service.submitRsvp).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("rejects excessively long dietary notes", async () => {
    const request = new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST",
      body: JSON.stringify({
        dietaryRestrictions: "a".repeat(2001),
        guests: [{ guest_id: guestId, event_responses: [] }],
      }),
    });
    const response = await POST(request, { params: { token } });
    expect(response.status).toBe(400);
    expect(service.submitRsvp).not.toHaveBeenCalled();
  });

  it("rejects malformed and incomplete RSVP bodies", async () => {
    const malformed = await POST(new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST", body: "{not-json",
    }), { params: { token } });
    expect(malformed.status).toBe(400);

    const incomplete = await POST(new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST", body: JSON.stringify({ guests: [{ guest_id: guestId }] }),
    }), { params: { token } });
    expect(incomplete.status).toBe(400);
    expect(service.submitRsvp).not.toHaveBeenCalled();
  });

  it("rejects oversized guest lists and unsupported RSVP values", async () => {
    const tooManyGuests = Array.from({ length: 41 }, () => ({ guest_id: guestId, event_responses: [] }));
    const oversized = await POST(new NextRequest(`https://wedding.test/api/rsvp/${token}`, { method: "POST", body: JSON.stringify({ guests: tooManyGuests }) }), { params: { token } });
    expect(oversized.status).toBe(400);

    const invalidValue = await POST(new NextRequest(`https://wedding.test/api/rsvp/${token}`, {
      method: "POST", body: JSON.stringify({ guests: [{ guest_id: guestId, event_responses: [{ eventId, rsvp: "Maybe" }] }] }),
    }), { params: { token } });
    expect(invalidValue.status).toBe(400);
  });
});
