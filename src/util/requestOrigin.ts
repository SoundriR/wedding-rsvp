import type { NextRequest } from "next/server";

export function requiresHttps() {
  return process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview" ||
    (process.env.NODE_ENV === "production" && !!process.env.APP_ORIGIN);
}

// The TLS terminator preserves Host and overwrites forwarding headers.
export function trustedHost(headers: Headers) {
  try {
    const configured = process.env.APP_ORIGIN;
    if (!configured) return false;
    const url = new URL(configured);
    const forwarded = headers.get("x-forwarded-host");
    return url.origin === configured && url.protocol === "https:" &&
      url.hostname.includes(".") && !url.hostname.endsWith(".localhost") &&
      !/^[\d.]+$/.test(url.hostname) && headers.get("host") === url.host &&
      (forwarded === null || forwarded === url.host);
  } catch {
    return false;
  }
}

export function getSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (requiresHttps()) {
    return trustedHost(request.headers) && origin === process.env.APP_ORIGIN ? origin : null;
  }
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
