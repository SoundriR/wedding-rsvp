import { beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn(), signOut: vi.fn() }));
vi.mock("@spiel-wedding/database/server", () => ({ createClient: () => ({ auth }) }));

import { login } from "@spiel-wedding/features/LoginForm/actions";

const credentials = { email: "test@example.invalid", password: crypto.randomUUID() };
beforeEach(() => { vi.clearAllMocks(); });

it("accepts the admin role from app_metadata", async () => {
  auth.signInWithPassword.mockResolvedValue({ data: { user: { app_metadata: { role: "admin" } } } });
  expect(await login(credentials)).toBe("ok");
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("rejects a self-assigned role and closes the local session", async () => {
  auth.signInWithPassword.mockResolvedValue({ data: { user: { user_metadata: { role: "admin" } } } });
  expect(await login(credentials)).toBe("denied");
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("does not disclose the authentication error", async () => {
  auth.signInWithPassword.mockResolvedValue({ error: new Error("internal detail"), data: {} });
  expect(await login(credentials)).toBe("invalid");
});
