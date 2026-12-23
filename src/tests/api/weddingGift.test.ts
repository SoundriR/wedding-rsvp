import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "../../app/api/rsvp/[token]/route";
import { getWeddingGift } from "../../config/wedding-gift.server";
import type { Person } from "../../util/invitation";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));
vi.mock("server-only", () => ({}));

const demoIban = "IT00X0000000000000000000000";
const syntheticIban = "IT78X0000000000000000000000"; // MOD 97 passes with a fictitious bank code.
const owner: Person = {
  id: "owner", name: "Demo", self: true, status: "Accepted", open: true, note: null, revision: 1,
};
const member: Person = { ...owner, id: "member", self: false };

beforeEach(() => {
  vi.stubEnv("WEDDING_GIFT_ENABLED", "true");
  vi.stubEnv("WEDDING_GIFT_IBAN", demoIban);
  vi.stubEnv("WEDDING_GIFT_ACCOUNT_HOLDER", "Intestatario di esempio");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("APP_ORIGIN", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic");
  rpc.mockReset().mockResolvedValueOnce({ data: true });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

function read(authorization = "Bearer " + "a".repeat(64)) {
  return GET(new NextRequest("https://example.test/api/rsvp/access?confirmed=true", {
    headers: { authorization },
  }), { params: Promise.resolve({ token: "access" }) });
}

it.each([
  { people: [owner, { ...member, status: "Declined" }] },
  { people: [{ ...owner, open: false }] },
])("includes the demo coordinates only in the confirmed owner's no-store response", async ({ people }) => {
  rpc.mockResolvedValueOnce({ data: { people } });
  const response = await read();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect((await response.json()).weddingGift).toEqual({
    iban: demoIban, accountHolder: "Intestatario di esempio", demo: true,
  });
});

it.each(["No Response", "Declined"] as const)("omits coordinates for a %s owner with a confirmed member", async status => {
  rpc.mockResolvedValueOnce({ data: { people: [{ ...owner, status }, member] } });
  const response = await read();
  expect(response.status).toBe(200);
  expect(await response.text()).not.toMatch(/weddingGift|IT00X|Intestatario/);
});

it.each([["revoked or inactive", null, 404], ["database outage", { message: "unavailable" }, 503]])(
  "omits coordinates when access is %s",
  async (_case, error, expected) => {
    rpc.mockResolvedValueOnce({ data: null, error });
    const response = await read();
    expect(response.status).toBe(expected);
    expect(await response.text()).not.toContain(demoIban);
  },
);

it("ignores query flags and rejects a missing credential before reading the RSVP", async () => {
  const response = await read("");
  expect(response.status).toBe(404);
  expect(await response.text()).not.toContain(demoIban);
  expect(rpc).not.toHaveBeenCalled();
});

it.each([
  ["WEDDING_GIFT_ENABLED", "false"],
  ["WEDDING_GIFT_IBAN", ""],
  ["WEDDING_GIFT_ACCOUNT_HOLDER", "  "],
  ["VERCEL_ENV", "production"],
  ["VERCEL_ENV", "preview"],
  ["VERCEL", "1"],
])("fails closed with %s=%s while leaving the invite readable", async (name, value) => {
  vi.stubEnv(name, value);
  rpc.mockResolvedValueOnce({ data: { people: [owner] } });
  const response = await read();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ people: [owner] });
});

it("normalizes the sample and validates the formal format in simulated Vercel Production", () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("WEDDING_GIFT_IBAN", syntheticIban.toLowerCase().replace(/(.{4})/g, "$1 "));
  expect(getWeddingGift()?.iban).toBe(syntheticIban);
  vi.stubEnv("WEDDING_GIFT_IBAN", "gb56 zzzz 0000 0000 0000 00");
  expect(getWeddingGift()?.iban).toBe("GB56ZZZZ00000000000000");
});

it.each([demoIban, "IT79" + syntheticIban.slice(4), "IT48XABCD000000000000000000", "ZZ66000000000000000000"])(
  "rejects a synthetic invalid IBAN in simulated Vercel Production",
  iban => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("WEDDING_GIFT_IBAN", iban);
    expect(getWeddingGift()).toBeUndefined();
  },
);
