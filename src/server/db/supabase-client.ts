import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isTestMode, requireSupabaseEnv } from "@/server/env";

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (isTestMode()) {
    throw new Error("Supabase admin client unavailable in test mode");
  }
  if (!adminClient) {
    const { url, serviceRoleKey } = requireSupabaseEnv();
    adminClient = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}