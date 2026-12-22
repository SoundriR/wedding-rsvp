import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { createClient } from "@spiel-wedding/database/server";
import { getSameOrigin } from "@spiel-wedding/util/requestOrigin";

export const dynamic = "force-dynamic";

const privateHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

export function GET() {
  const nonce = randomBytes(16).toString("base64");
  return new Response(`<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accesso riservato | Roberto &amp; Sara</title></head>
<body><main><h1>Accesso riservato</h1>
<p id="status" role="status">Apri il link riservato per accedere.</p>
<form method="post" action="/admin/access" autocomplete="off">
<input type="hidden" name="token_hash" id="credential">
<button id="submit" disabled>Accedi</button>
</form></main>
<script nonce="${nonce}">
const token = new URLSearchParams(location.hash.slice(1)).get("token_hash");
history.replaceState(null, "", "/admin/access");
if (token && /^[A-Za-z0-9_-]{32,128}$/.test(token)) {
  document.getElementById("credential").value = token;
  document.getElementById("submit").disabled = false;
  document.getElementById("status").textContent = "Conferma per accedere alla gestione degli invitati.";
}
document.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  try {
    const response = await fetch("/admin/access", {
      method: "POST", redirect: "manual", body: new URLSearchParams(new FormData(event.target))
    });
    if (response.type === "opaqueredirect") return location.replace("/");
  } catch {}
  document.getElementById("status").textContent = "Accesso non disponibile. Riprova.";
};
</script></body></html>`, {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `default-src 'none'; connect-src 'self'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'`,
    },
  });
}

export async function POST(request: NextRequest) {
  const invalid = () => new Response("Accesso non disponibile. Richiedi un nuovo link.", {
    status: 403,
    headers: privateHeaders,
  });
  if (!getSameOrigin(request) ||
      !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") ||
      Number(request.headers.get("content-length") ?? 0) > 1024) return invalid();
  const body = await request.text();
  if (body.length > 1024) return invalid();
  const tokenHash = new URLSearchParams(body).get("token_hash");
  if (!tokenHash || !/^[A-Za-z0-9_-]{32,128}$/.test(tokenHash)) return invalid();

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
  if (error || !user) return invalid();
  if (user.app_metadata?.role !== "admin") {
    await supabase.auth.signOut({ scope: "local" });
    return invalid();
  }
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location: "/" } });
}
