# Studio 23 Salon OS

Production-oriented salon booking and stylist admin app for **Vercel** (static React + serverless API) and **Supabase** (Postgres + Auth).

## Quick Supabase setup (~2 minutes)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. In the SQL editor, run the migration file  
   `supabase/migrations/20251222120000_initial.sql` (idempotent).
3. Copy **Project URL**, **anon key**, and **service role key** into Vercel env vars (names below).
4. In Supabase **Authentication → Users**, create the stylist account (email + password).
5. Deploy to Vercel; sign in at `/admin` with that account. The first successful login links the user to `salon_stylists` for the default salon.

## Environment variables (names only)

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Public anon key (Auth cookies) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side DB access (Vercel API only) |
| `APP_BASE_URL` | Canonical site URL for booking links & QR |
| `DEFAULT_SALON_SLUG` | Default salon slug (default: `studio-23`) |
| `VITE_APP_BASE_URL` | Optional client-side base URL override |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Optional Stripe adapter |
| `SQUARE_ACCESS_TOKEN` / `SQUARE_WEBHOOK_SIGNATURE_KEY` | Optional Square adapter |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` / `PAYPAL_WEBHOOK_ID` | Optional PayPal adapter |
| `STUDIO23_TEST_MODE` | `1` for in-memory DB in Vitest only |

**Do not set** `STUDIO23_ADMIN_TOKEN` — admin auth uses Supabase sessions (HttpOnly cookies).

## Local development

```bash
npm install
cp .env.example .env   # fill Supabase values for full stack
npm run dev            # Vite on :5173, API on :3001 (proxied)
```

- `npm run build` — typecheck + production Vite build  
- `npm run test` — Vitest integration tests (in-memory mode)  
- `npm run typecheck` — TypeScript only  

## Routes

| Path | Description |
|---|---|
| `/studio-23` | Public booking page |
| `/admin` | Stylist console (PWA-friendly) |
| `/studio-23-admin` | Redirect alias to `/admin` |
| `/api/*` | Serverless API (`api/[...path].ts`) |

## Architecture notes

- **Data:** Postgres tables + RLS; server uses service role with stylist session checks on admin routes.
- **Payments:** `payments` ledger + `PaymentAdapter` pattern; **manual payment link** is live; Stripe/Square/PayPal stubs + webhook route scaffolding.
- **Security:** Zod validation, booking rate limits + honeypot, security headers in `vercel.json`.
- **No demo DB fallback** in production when tables are empty (tests use `STUDIO23_TEST_MODE` only).

## Legacy Zo / Bun

`server.ts` and `bun:sqlite` storage remain for historical reference but are **not** used by Vercel deploys. Use `npm run dev` and the `api/` handler instead.