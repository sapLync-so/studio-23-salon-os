import { useState } from "react";
import { loginStylist } from "@/lib/studio23-api";

export function AdminLoginPanel({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await loginStylist(email.trim(), password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <h1 className="font-display text-2xl font-medium text-[var(--atelier-fg)]">Stylist sign in</h1>
      <p className="mt-2 text-sm text-[var(--atelier-muted)]">
        Sign in with the email linked to your Supabase Auth account.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block text-sm">
          <span className="text-[var(--atelier-muted)]">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-bg)] px-3 py-2.5"
          />
        </label>
        <label className="block text-sm">
          <span className="text-[var(--atelier-muted)]">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-bg)] px-3 py-2.5"
          />
        </label>
        {error ? <p className="text-sm text-[var(--atelier-rose)]">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-[var(--atelier-ink)] px-4 py-3 text-sm font-medium text-[var(--atelier-bg)] disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}