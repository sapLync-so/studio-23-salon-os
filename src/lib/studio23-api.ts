export const STUDIO23_ADMIN_KEY_STORAGE = "studio23-admin-key";

export function getStoredAdminKey() {
  return localStorage.getItem(STUDIO23_ADMIN_KEY_STORAGE) ?? "";
}

export function setStoredAdminKey(key: string) {
  localStorage.setItem(STUDIO23_ADMIN_KEY_STORAGE, key);
}

export function clearStoredAdminKey() {
  localStorage.removeItem(STUDIO23_ADMIN_KEY_STORAGE);
}

export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
  headers: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(url, {
    ...init,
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
