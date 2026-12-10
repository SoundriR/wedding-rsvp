import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const supabase = vi.hoisted(() => ({
  auth: { getUser: vi.fn(), getSession: vi.fn() },
  rpc: vi.fn(),
}));
vi.mock("@spiel-wedding/database/server", () => ({ createClient: () => supabase }));
vi.mock("server-only", () => ({}));

import { GET, POST } from "@spiel-wedding/app/api/admin/rsvp-token/route";

const groupId = "11111111-1111-4111-8111-111111111111";

describe("admin RSVP token API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const claims = Buffer.from(JSON.stringify({ amr: [{ timestamp: Math.floor(Date.now() / 1000) }] })).toString("base64url");
    supabase.auth.getSession.mockResolvedValue({ data: { session: { access_token: `header.${claims}.signature` } } });
    supabase.auth.getUser.mockResolvedValue({ data: { user: { app_metadata: { role: "admin" } } }, error: null });
    supabase.rpc.mockResolvedValue({ data: [], error: null });
  });

  it("rejects authenticated users without the trusted admin claim", async () => {
    supabase.auth.getUser.mockResolvedValue({ data: { user: { app_metadata: { role: "guest" } } }, error: null });
    const response = await GET();
    expect(response.status).toBe(401);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("lists only token status through the admin RPC", async () => {
    supabase.rpc.mockResolvedValue({ data: [{ group_id: groupId, expires_at: null, revoked_at: null }], error: null });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(supabase.rpc).toHaveBeenCalledWith("list_rsvp_token_statuses");
    expect(JSON.stringify(await response.json())).not.toContain("token_hash");
  });

  it("issues a token for the authenticated admin and returns it once", async () => {
    supabase.rpc.mockResolvedValue({ data: "a".repeat(64), error: null });
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const response = await POST(new NextRequest("https://wedding.test/api/admin/rsvp-token", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://wedding.test" },
      body: JSON.stringify({ groupId, expiresAt }),
    }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ token: "a".repeat(64) });
    expect(supabase.rpc).toHaveBeenCalledWith("issue_rsvp_token", { p_group_id: groupId, p_expires_at: expiresAt });
  });

  it("rejects invalid group identifiers and distant expirations", async () => {
    const badGroup = await POST(new NextRequest("https://wedding.test/api/admin/rsvp-token", {
      method: "POST", headers: { origin: "https://wedding.test" },
      body: JSON.stringify({ groupId: "bad", expiresAt: new Date(Date.now() + 60_000).toISOString() }),
    }));
    expect(badGroup.status).toBe(400);

    const tooFar = await POST(new NextRequest("https://wedding.test/api/admin/rsvp-token", {
      method: "POST", headers: { origin: "https://wedding.test" },
      body: JSON.stringify({ groupId, expiresAt: new Date(Date.now() + 400 * 86_400_000).toISOString() }),
    }));
    expect(tooFar.status).toBe(400);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});
