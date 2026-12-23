import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Database, Json } from "@spiel-wedding/types/supabase.types";
import { SubmitRsvpPayload } from "@spiel-wedding/types/Guest";
import { isPersonallyConfirmed, type Invitation } from "@spiel-wedding/util/invitation";
import { getWeddingGift } from "@spiel-wedding/config/wedding-gift.server";

const getServiceClient = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("RSVP server configuration is incomplete");
  }
  return createSupabaseClient<Database>(url, serviceRoleKey, {
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(8000) }),
    },
    auth: { autoRefreshToken: false, persistSession: false },
  });
};

const tokenEncryptionKey = () => {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) throw new Error("RSVP server configuration is incomplete");
  return createHash("sha256").update(`wedding-rsvp-token-encryption:${serviceRoleKey}`).digest();
};

export function newArchive() {
  const token = randomBytes(32).toString("hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token,"utf8"),cipher.final()]);
  return { hash:createHash("sha256").update(token).digest("hex"), ciphertext:ciphertext.toString("base64"), iv:iv.toString("base64"), tag:cipher.getAuthTag().toString("base64") };
}

export const persistGuestRsvpToken = async (guestId: string, token: string) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const client = getServiceClient() as any;
  const { data, error } = await client.from("rsvp_access_tokens").update({
    token_ciphertext: ciphertext.toString("base64"), token_iv: iv.toString("base64"), token_tag: cipher.getAuthTag().toString("base64"),
  }).eq("guest_id", guestId)
    .eq("token_hash", `\\x${createHash("sha256").update(token).digest("hex")}`)
    .is("revoked_at", null).select("guest_id").maybeSingle();
  if (error || !data) throw new Error("Unable to securely store RSVP token");
};

export const getGuestRsvpLinks = async () => {
  const client = getServiceClient() as any;
  const { data, error } = await client.from("rsvp_access_tokens")
    .select("guest_id, token_ciphertext, token_iv, token_tag, expires_at, revoked_at, created_at")
    .not("guest_id", "is", null).is("revoked_at", null);
  if (error) throw new Error("Unable to read RSVP token links");
  return (data ?? []).flatMap((row: any) => {
    if (!row.token_ciphertext || !row.token_iv || !row.token_tag || (row.expires_at && new Date(row.expires_at) <= new Date())) return [];
    try {
      const decipher = createDecipheriv("aes-256-gcm", tokenEncryptionKey(), Buffer.from(row.token_iv, "base64"));
      decipher.setAuthTag(Buffer.from(row.token_tag, "base64"));
      const token = Buffer.concat([decipher.update(Buffer.from(row.token_ciphertext, "base64")), decipher.final()]).toString("utf8");
      return [{ guest_id: row.guest_id as string, token }];
    } catch { return []; }
  });
};

export const consumeRsvpRateLimit = async (
  token: string,
  ip: string,
  action: "read" | "submit"
) => {
  const { data, error } = await getServiceClient().rpc("consume_rsvp_rate_limit", {
    p_token: token,
    p_ip: ip,
    p_action: action,
  });
  if (error) throw new Error("Rate limit check failed");
  return data;
};

export const readRsvpGroup = async (token: string) => {
  const { data, error } = await getServiceClient().rpc("get_rsvp_group", {
    p_token: token,
  });
  if (error) throw new Error("Unable to read RSVP invitation");
  return data as Json;
};

export const readRsvpGuest = async (token: string) => {
  const { data, error } = await getServiceClient().rpc("get_rsvp_guest", { p_token: token });
  if (error) throw new Error("RSVP unavailable");
  const invitation = data as Invitation | null;
  if (!invitation?.people?.some(isPersonallyConfirmed)) return invitation;
  const weddingGift = getWeddingGift();
  return weddingGift ? { ...invitation, weddingGift } : invitation;
};

export const submitGuestRsvp = async (token: string, payload: Json) => {
  const { data, error } = await getServiceClient().rpc("submit_guest_rsvp", { p_token: token, p_payload: payload });
  if (error?.code === "P0001") throw new Error("RSVP conflict");
  if (error) throw new Error("RSVP unavailable");
  return data;
};

export const submitRsvp = async (token: string, payload: SubmitRsvpPayload) => {
  const { data, error } = await getServiceClient().rpc("submit_group_rsvp", {
    p_token: token,
    p_payload: payload as unknown as Json,
  });
  if (error) throw new Error("Unable to save RSVP");
  return data;
};
