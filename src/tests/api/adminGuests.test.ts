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
  newArchive: () => ({hash:"digest",ciphertext:"encrypted"}), getGuestRsvpLinks: mocks.getLinks,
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

  it("requires a standalone reset with a current revision and admin session", async () => {
    const reset = { resetGuestId: first.guest_id, revision: 3 };
    expect((await post(reset, "https://other.test")).status).toBe(403);
    expect((await post({ ...reset, edit: {} })).status).toBe(400);
    mocks.auth.getUser.mockResolvedValueOnce(success({ user: { app_metadata: {} } }));
    expect((await post(reset)).status).toBe(401);
    mocks.auth.getSession.mockResolvedValueOnce(success({ session: null }));
    expect((await post(reset)).status).toBe(401);
    expect(mocks.rpc).not.toHaveBeenCalled();
    mocks.rpc.mockResolvedValueOnce(success(true)).mockResolvedValueOnce(success(false)).mockResolvedValueOnce(failed);
    expect((await post(reset)).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("reset_wedding_rsvp", { p_guest_id: first.guest_id, p_revision: 3 });
    expect((await post(reset)).status).toBe(409);
    expect((await post(reset)).status).toBe(500);
  });

  it("validates the stay flag and preserves explicit revocation", async () => {
    const edit = { ...row, guestId: first.guest_id };
    for (const overnight_stay of [null, 1, "true"]) {
      expect((await post({edit:{...edit,overnight_stay}})).status).toBe(400);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
    mocks.rpc.mockResolvedValue(success(true));
    for (const overnight_stay of [true,false]) {
      expect((await post({edit:{...edit,overnight_stay}})).status).toBe(200);
      expect(mocks.rpc).toHaveBeenLastCalledWith("manage_wedding", {
        p_rows:[expect.objectContaining({overnight_stay})],
      });
    }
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

  const row={firstName:"Marco",lastName:"Demo",group:"A",delegate:true,greeting:"Caro Marco"};
  it("imports people and encrypted links in one transaction",async()=>{
    mocks.rpc.mockResolvedValueOnce(success("imported"));
    expect(await (await post({csv:true,rows:[row,{...row,firstName:"Andrea",delegate:false}]})).json())
      .toEqual({success:true,alreadyImported:false});
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.rpc.mock.calls[0][0]).toBe("import_wedding_guests");
    expect(mocks.rpc.mock.calls[0][1].p_rows[0]).toMatchObject({...row,hash:"digest",ciphertext:"encrypted"});
  });
  it("reports a replay without rotating invitation links", async () => {
    mocks.rpc.mockResolvedValueOnce(success("already_imported"));
    expect(await (await post({csv:true,rows:[row]})).json()).toEqual({success:true,alreadyImported:true});
    expect(mocks.persist).not.toHaveBeenCalled();
  });
  it("reports transaction failure without issuing replacement links",async()=>{
    mocks.rpc.mockResolvedValueOnce(failed);
    expect((await post({rows:[row]})).status).toBe(409);
    expect(mocks.persist).not.toHaveBeenCalled();
  });

  it("clears the surname and stores the trimmed greeting without altering the token", async () => {
    const greeting = "Carissimi amici, grazie d’essere qui! À bientôt.";
    mocks.rpc.mockResolvedValue(success(true));
    expect((await post({ edit: { ...row, guestId: first.guest_id, lastName: "  ", greeting: `  ${greeting}  ` } })).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).toHaveBeenCalledWith("manage_wedding", {
      p_rows: [expect.objectContaining({guestId:first.guest_id, lastName:null, greeting})],
    });
    expect(mocks.persist).not.toHaveBeenCalled();
  });
  it.each([{...row,group:""},{...row,firstName:" "},{...row,greeting:""},{...row,greeting:"   "}])("rejects incomplete csv",async invalid=>{
    expect((await post({rows:[invalid]})).status).toBe(400);
  });

  it("recovers a missing link by issuing a new one and reports storage failures", async () => {
    mocks.rpc.mockResolvedValue(success(firstToken));
    mocks.persist.mockRejectedValueOnce(new Error("storage error"));
    expect((await post({ guestId: first.guest_id })).status).toBe(502);
    const response = await post({ guestId: first.guest_id });
    expect(await response.json()).toEqual({ link: `${origin}/invite/access#${firstToken}` });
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
    expect((await post({ edit: { ...row, guestId: first.guest_id, firstName: "Marco", lastName: "Demo", group: "Demo" } })).status).toBe(200);
    expect((await post({ deactivateGuestId: first.guest_id })).status).toBe(200);
    expect(mocks.rpc.mock.calls).toEqual([
      ["manage_wedding", { p_rows: [expect.objectContaining({guestId:first.guest_id})] }],
      ["admin_deactivate_guest", { p_guest_id: first.guest_id }],
    ]);
  });
});
