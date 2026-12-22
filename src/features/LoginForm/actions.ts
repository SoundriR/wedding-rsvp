"use server";

import { createClient } from "@spiel-wedding/database/server";
import { LoginFormData } from "./types";

export async function login({ email, password }: LoginFormData) {
  const supabase = await createClient();
  const { error, data } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return "invalid";
  if (data.user.app_metadata?.role !== "admin") {
    await supabase.auth.signOut({ scope: "local" });
    return "denied";
  }
  return "ok";
}
