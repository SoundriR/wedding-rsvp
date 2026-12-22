import "server-only";

import { createClient } from "./server";

export async function getAdminClient() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;

  const { data: { user }, error } = await supabase.auth.getUser(session.access_token);
  if (error || user?.app_metadata?.role !== "admin") return null;

  // Supabase preserves the authentication time across JWT refreshes.
  try {
    const claims = JSON.parse(Buffer.from(session.access_token.split(".")[1], "base64url").toString("utf8"));
    const timestamps = (claims.amr as Array<{ timestamp: number }>).map(({ timestamp }) => timestamp);
    const age = Date.now() / 1000 - Math.min(...timestamps);
    return age >= 0 && age < 8 * 60 * 60 ? supabase : null;
  } catch {
    return null;
  }
}
