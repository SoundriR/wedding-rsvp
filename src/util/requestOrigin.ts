import type { NextRequest } from "next/server";

export function getSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  try {
    const url = new URL(origin);
    // Next.js can normalize nextUrl.hostname to localhost on a loopback listener.
    const host = request.headers.get("host") ?? request.nextUrl.host;
    return url.origin === origin && url.host === host && url.protocol === request.nextUrl.protocol
      ? origin
      : null;
  } catch {
    return null;
  }
}
