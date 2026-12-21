import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { getSameOrigin, trustedHost } from "../util/requestOrigin";

afterEach(() => { vi.unstubAllEnvs(); });

it("pins the external origin even on an internal HTTP hop", () => {
  vi.stubEnv("NODE_ENV", "production");
  const origin = "https://wedding.example";
  vi.stubEnv("APP_ORIGIN", origin);
  const check = (extra: Record<string, string>) => getSameOrigin(new NextRequest("http://internal/admin", {
    headers: { host: "wedding.example", origin, ...extra },
  }));
  expect(check({})).toBe(origin);
  expect(check({ origin: "http://wedding.example", "x-forwarded-proto": "https" })).toBeNull();
  expect(check({ "x-forwarded-host": "other.example" })).toBeNull();
  expect(check({ host: "evil.example", origin: "https://evil.example" })).toBeNull();
});

it.each(["", "http://wedding.example", "https://localhost", "https://192.168.1.1", "https://[::1]"])(
  "rejects unsafe production configuration %s", origin => {
    vi.stubEnv("APP_ORIGIN", origin);
    expect(trustedHost(new Headers({ host: origin.split("//")[1] ?? "" }))).toBe(false);
  }
);

it("accepts only matching LAN origins in development", () => {
  vi.stubEnv("NODE_ENV", "development");
  const origin = "http://192.168.2.3:3000";
  const request = new NextRequest("http://localhost:3000/admin", {
    headers: { host: "192.168.2.3:3000", origin },
  });
  expect(getSameOrigin(request)).toBe(origin);
  request.headers.set("origin", "http://localhost:3000");
  expect(getSameOrigin(request)).toBeNull();
});
