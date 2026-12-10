const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@supabase/supabase-js");

async function main() {
  const [userId, origin = "http://127.0.0.1:3000"] = process.argv.slice(2);
  if (!userId) throw new Error("Uso: node scripts/local-admin-link.cjs <ID utente Auth>");

  loadEnvConfig(process.cwd());
  const apiUrl = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const siteUrl = new URL(origin);
  for (const url of [apiUrl, siteUrl]) {
    if (!["http:", "https:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
      throw new Error("Usa esclusivamente URL locali.");
    }
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("Configura la service-role key locale.");
  const supabase = createClient(apiUrl.origin, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error } = await supabase.auth.admin.getUserById(userId);
  if (error || !user?.email || user.app_metadata?.role !== "admin") {
    throw new Error("L’ID deve appartenere a un amministratore Auth locale con email.");
  }
  const link = await supabase.auth.admin.generateLink({ type: "magiclink", email: user.email });
  if (link.error || !link.data.properties?.hashed_token) throw new Error("Impossibile generare il link riservato.");
  const url = new URL("/admin/access", siteUrl);
  url.hash = new URLSearchParams({ token_hash: link.data.properties.hashed_token }).toString();
  console.log(url.toString());
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
