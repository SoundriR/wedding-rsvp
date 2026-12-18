const { createClient } = require("@supabase/supabase-js");
async function main() {
  const url = "http://127.0.0.1:54321";
  if (process.env.NEXT_PUBLIC_SUPABASE_URL !== url) throw Error();
  const client = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { email, password } = JSON.parse(require("fs").readFileSync(0, "utf8"));
  if (!email || password.length < 12) throw Error();
  const { error } = await client.auth.admin.createUser({
    email, password, email_confirm: true, app_metadata: { role: "admin" },
  });
  if (error) throw Error();
  console.log("Account locale creato. Apri il collegamento Admin.");
}
main().catch(() => process.exitCode = 1);
