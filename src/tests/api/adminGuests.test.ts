import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), getUser: vi.fn() },
  rpc: vi.fn(),
  getLinks: vi.fn(),
  persist: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@spiel-wedding/database/server", () => ({ createClient: () => mocks }));
vi.mock("@spiel-wedding/database/rsvpService", () => ({
  getGuestRsvpLinks: mocks.getLinks,
  persistGuestRsvpToken: mocks.persist,
}));

import { GET, POST } from "@spiel-wedding/app/api/admin/guests/route";

const origin = "https://wedding.test";
const first = { guest_id: "11111111-1111-4111-8111-111111111111", firstName: "Marco", lastName: "Demo" };
const second = { guest_id: "22222222-2222-4222-8222-222222222222", firstName: "Giulia", lastName: "Demo" };
const firstToken = "a".repeat(64);
const secondToken = "b".repeat(64);
const success = (data: unknown) => ({ data, error: null });
const failed = { data: null, error: new Error("failed") };
const post = (body: unknown, from = origin) => POST(new NextRequest(`${origin}/api/admin/guests`, {
  method: "POST",
  headers: { origin: from, "Content-Type": "application/json" },
  body: JSON.stringify(body),
}));
const session = (age = 0) => {
  const claims = { amr: [{ timestamp: Math.floor(Date.now() / 1000) - age }] };
  return { session: { access_token: `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature` } };
};

describe("admin guest management API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.auth.getSession.mockResolvedValue(success(session()));
    mocks.auth.getUser.mockResolvedValue(success({ user: { app_metadata: { role: "admin" } } }));
    mocks.getLinks.mockResolvedValue([]);
    mocks.persist.mockResolvedValue(undefined);
  });

  it("lists guests and recovered links for an admin without caching", async () => {
    mocks.rpc.mockResolvedValue(success([first]));
    mocks.getLinks.mockResolvedValue([{ guest_id: first.guest_id, token: firstToken }]);
    const response = await GET();
    expect(await response.json()).toEqual({ guests: [first], links: [{ guest_id: first.guest_id, token: firstToken }] });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.rpc).toHaveBeenCalledWith("list_guest_rsvp_statuses");
  });

  it("rejects anonymous, non-admin, expired and cross-origin access", async () => {
    mocks.auth.getSession.mockResolvedValueOnce(success({ session: null }));
    expect((await GET()).status).toBe(401);
    mocks.auth.getUser.mockResolvedValueOnce(success({ user: { user_metadata: { role: "admin" } } }));
    expect((await post({ guestId: first.guest_id })).status).toBe(401);
    mocks.auth.getSession.mockResolvedValueOnce(success(session(8 * 60 * 60)));
    expect((await GET()).status).toBe(401);
    expect((await post({ guestId: first.guest_id }, "https://elsewhere.test")).status).toBe(403);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("creates a single guest and archives their link", async () => {
    mocks.rpc.mockResolvedValueOnce(success({ guests: [first], created: 1 })).mockResolvedValueOnce(success(firstToken));
    const response = await post({ rows: [{ firstName: " Marco ", lastName: "Demo" }] });
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenNthCalledWith(1, "admin_import_guests", { p_rows: [{ firstName: "Marco", lastName: "Demo", group: "" }] });
    expect(mocks.rpc).toHaveBeenNthCalledWith(2, "issue_guest_rsvp_token", { p_guest_id: first.guest_id, p_expires_at: expect.any(String) });
    expect(mocks.persist).toHaveBeenCalledWith(first.guest_id, firstToken);
  });

  it("imports a group with distinct tokens associated with the correct guests", async () => {
    mocks.rpc.mockResolvedValueOnce(success({ guests: [first, second], created: 2 }))
      .mockResolvedValueOnce(success(firstToken)).mockResolvedValueOnce(success(secondToken));
    const response = await post({ rows: [{ ...first, group: "Demo" }, { ...second, group: "Demo" }] });
    expect(response.status).toBe(200);
    expect((await response.json()).links).toEqual([
      { guestId: first.guest_id, name: "Marco Demo", url: `${origin}/invite/${firstToken}` },
      { guestId: second.guest_id, name: "Giulia Demo", url: `${origin}/invite/${secondToken}` },
    ]);
    expect(mocks.persist.mock.calls).toEqual([[first.guest_id, firstToken], [second.guest_id, secondToken]]);
  });

  it.each(["issue", "archive"])("reports a partial import when link %s fails and continues", async (failure) => {
    mocks.rpc.mockResolvedValueOnce(success({ guests: [first, second], created: 2 }))
      .mockResolvedValueOnce(failure === "issue" ? failed : success(firstToken)).mockResolvedValueOnce(success(secondToken));
    if (failure === "archive") mocks.persist.mockRejectedValueOnce(new Error("storage error"));
    const response = await post({ rows: [first, second] });
    expect(response.status).toBe(207);
    expect(await response.json()).toMatchObject({
      result: { created: 2 },
      missingLinks: [{ guestId: first.guest_id, name: "Marco Demo" }],
      links: [{ guestId: second.guest_id }],
    });
  });

  it("recovers a missing link by issuing a new one and reports storage failures", async () => {
    mocks.rpc.mockResolvedValue(success(firstToken));
    mocks.persist.mockRejectedValueOnce(new Error("storage error"));
    expect((await post({ guestId: first.guest_id })).status).toBe(502);
    const response = await post({ guestId: first.guest_id });
    expect(await response.json()).toEqual({ link: `${origin}/invite/${firstToken}` });
  });

  it("uses the browser host when Next.js normalizes the loopback URL", async () => {
    mocks.rpc.mockResolvedValue(success(firstToken));
    const response = await POST(new NextRequest("http://localhost:3018/api/admin/guests", {
      method: "POST",
      headers: { host: "127.0.0.1:3018", origin: "http://127.0.0.1:3018", "Content-Type": "application/json" },
      body: JSON.stringify({ guestId: first.guest_id }),
    }));
    expect(await response.json()).toEqual({ link: `http://127.0.0.1:3018/invite/${firstToken}` });
  });

  it("keeps the guest list available on archive failure", async () => {
    mocks.rpc.mockResolvedValue(success([first]));
    mocks.getLinks.mockRejectedValue(new Error("storage error"));
    expect(await (await GET()).json()).toEqual({ guests: [first], links: [], archiveUnavailable: true });
  });

  it("edits and deactivates the selected guest", async () => {
    mocks.rpc.mockResolvedValue(success(true));
    expect((await post({ edit: { guestId: first.guest_id, firstName: "Marco", lastName: "Demo", group: "Demo" } })).status).toBe(200);
    expect((await post({ deactivateGuestId: first.guest_id })).status).toBe(200);
    expect(mocks.rpc.mock.calls).toEqual([
      ["admin_update_guest", { p_guest_id: first.guest_id, p_first_name: "Marco", p_last_name: "Demo", p_group: "Demo" }],
      ["admin_deactivate_guest", { p_guest_id: first.guest_id }],
    ]);
  });
});
