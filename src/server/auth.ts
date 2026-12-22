import { createServerClient } from "@supabase/ssr";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { requireSupabaseEnv, isTestMode } from "@/server/env";
import { getStore } from "@/server/db";

const TEST_USER_ID = "test-auth-user";

export function createSupabaseForContext(c: Context) {
  const { url, anonKey } = isTestMode()
    ? { url: "http://localhost", anonKey: "test-anon-key" }
    : requireSupabaseEnv();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        const header = c.req.header("Cookie") ?? "";
        if (!header) return [];
        return header.split(";").map((part) => {
          const trimmed = part.trim();
          const eq = trimmed.indexOf("=");
          if (eq === -1) return { name: trimmed, value: "" };
          return {
            name: trimmed.slice(0, eq),
            value: decodeURIComponent(trimmed.slice(eq + 1)),
          };
        });
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          setCookie(c, name, value, {
            httpOnly: true,
            secure: options.secure ?? process.env.NODE_ENV === "production",
            sameSite: "Lax",
            path: "/",
            maxAge: options.maxAge,
            expires: options.expires,
          });
        }
      },
    },
  });
}

export async function getSessionUserId(c: Context): Promise<string | null> {
  if (isTestMode()) {
    const testAuth = c.req.header("x-test-auth-user");
    if (testAuth === "1") return TEST_USER_ID;
    const sessionCookie = getCookie(c, "studio23-test-session");
    if (sessionCookie === "1") return TEST_USER_ID;
    return null;
  }
  const supabase = createSupabaseForContext(c);
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

export async function requireStylistSession(c: Context, salonId: string): Promise<Response | null> {
  const userId = await getSessionUserId(c);
  if (!userId) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const store = getStore();
  const allowed = await store.isStylistForSalon(salonId, userId);
  if (!allowed) {
    return c.json({ error: "Forbidden" }, 403);
  }
  return null;
}