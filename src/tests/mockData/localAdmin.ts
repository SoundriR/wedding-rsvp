import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@spiel-wedding/types/supabase.types";

export async function provisionLocalAdmin() {
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !serviceKey || !anonKey) {
    throw new Error("These integration fixtures require a loopback Supabase stack.");
  }
  const suffix = randomUUID();
  const connect = (key: string, role: string) => createClient<Database>(url.origin, key, {
    auth: { autoRefreshToken: false, persistSession: false, storageKey: `vitest-${suffix}-${role}` },
  });
  const service = connect(serviceKey, "service");
  const admin = connect(anonKey, "admin");
  const anonymous = connect(anonKey, "anonymous");
  const email = `vitest-${randomUUID()}@example.test`;
  const password = randomUUID() + randomUUID();
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "admin" } });
  if (created.error) throw created.error;
  const id = created.data.user.id;
  const signedIn = await admin.auth.signInWithPassword({ email, password });
  if (signedIn.error) {
    await service.auth.admin.deleteUser(id);
    throw signedIn.error;
  }
  return { admin, anonymous, dispose: () => service.auth.admin.deleteUser(id) };
}
