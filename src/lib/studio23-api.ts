export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
  headers: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...headers,
      ...(init?.headers as Record<string, string> | undefined),
    },
  });

  const text = await res.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }

  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export async function loginStylist(email: string, password: string): Promise<void> {
  await fetchJson("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutStylist(): Promise<void> {
  await fetchJson("/api/auth/logout", { method: "POST" });
}

export async function getSession(): Promise<{ authenticated: boolean }> {
  try {
    return await fetchJson("/api/auth/session");
  } catch {
    return { authenticated: false };
  }
}

export function getPublicBookingUrl(slug: string): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/${slug}`;
  }
  const base = import.meta.env.VITE_APP_BASE_URL ?? "";
  return base ? `${base.replace(/\/$/, "")}/${slug}` : `/${slug}`;
}