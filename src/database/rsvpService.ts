import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Database, Json } from "@spiel-wedding/types/supabase.types";
import { SubmitRsvpPayload } from "@spiel-wedding/types/Guest";

const getServiceClient = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("RSVP server configuration is incomplete");
  }
  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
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

export const submitRsvp = async (token: string, payload: SubmitRsvpPayload) => {
  const { data, error } = await getServiceClient().rpc("submit_group_rsvp", {
    p_token: token,
    p_payload: payload as unknown as Json,
  });
  if (error) throw new Error("Unable to save RSVP");
  return data;
};
