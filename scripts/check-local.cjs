require("@next/env").loadEnvConfig(process.cwd(), true);
const url = "http://127.0.0.1:54321";
if (process.env.NEXT_PUBLIC_SUPABASE_URL !== url) process.exit(1);
if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) process.exit(1);
if (process.argv.includes("--config")) process.exit(0);
const headers = { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY };
Promise.all(["/auth/v1/health", "/rest/v1/", "/storage/v1/status"].map(async path => {
  const result = await fetch(url + path, { headers, signal: AbortSignal.timeout(4000) });
  if (!result.ok) throw Error();
})).catch(() => process.exit(1));
