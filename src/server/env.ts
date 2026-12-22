export function isTestMode(): boolean {
  return process.env.STUDIO23_TEST_MODE === "1" || process.env.VITEST === "true" || process.env.NODE_ENV === "test";
}

export function getDefaultSalonSlug(): string {
  return process.env.DEFAULT_SALON_SLUG?.trim() || "studio-23";
}

export function getAppBaseUrl(): string {
  if (process.env.APP_BASE_URL?.trim()) {
    return process.env.APP_BASE_URL.trim().replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL?.trim()) {
    return `https://${process.env.VERCEL_URL.trim().replace(/\/$/, "")}`;
  }
  return "http://localhost:5173";
}

export function requireSupabaseEnv(): { url: string; anonKey: string; serviceRoleKey: string } {
  const url = process.env.SUPABASE_URL?.trim();
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anonKey || !serviceRoleKey) {
    throw new Error("Missing SUPABASE_URL, SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY");
  }
  return { url, anonKey, serviceRoleKey };
}