# Studio 23 Salon OS

Studio 23 Salon OS is a standalone Zo Site for Studio 23, an independent salon in Cranbury, NJ. Built for D'Andra, it replaces Fresha with a custom operating system. The architecture is structured for SapLync to reuse for other salon, braiding, barbering, loc, esthetics, and wellness clients.

## What this system does

- **Public booking page** at `/studio-23` — clients see services, availability, and submit booking requests
- **Private admin dashboard** at `/studio-23-admin` — owner-only panel for managing the entire business
- **Booking request flow** — new submissions arrive as requests for approval (or auto-approved in direct mode)
- **Client database** — full contact history, notes, rebooking status, consent tracking
- **Service/menu editor** — add, edit, and manage services with price, deposit, duration, and prep instructions
- **Appointment management** — update statuses (confirmed, completed, cancelled, no-show), sync to Google Calendar
- **Google Calendar integration** — mock-ready OAuth structure; connect button activates live sync once credentials added
- **Google Sheets integration** — sync clients, appointments, and forecast to a live spreadsheet
- **Gmail template engine** — edit all message templates (confirmations, reminders, aftercare, rebooking) and send test emails
- **Reports and forecasting** — monthly income, traffic, conversion rate, revenue by service
- **Reminders queue** — reminder records queued and ready for cron or admin-triggered delivery

## Architecture

```
src/
  lib/
    studio23-types.ts    — TypeScript interfaces for every entity
    studio23-data.ts     — In-memory demo seed data
    studio23-storage.ts  — SQLite-backed store with mock fallback
    studio23-api.ts      — Browser-side API helpers and token storage
  pages/
    studio23-public.tsx  — Public booking landing page
    studio23-admin.tsx   — Full admin dashboard with all CRUD interactions
server.ts                — Hono API server with all CRUD endpoints
data/                    — SQLite database file (gitignored)
```

## Implemented API routes

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Health check |
| GET | `/api/public/booking` | Salon info, services, availability for booking page |
| GET | `/api/admin/summary` | Dashboard data: salon, summary, forecast, traffic, connections |
| POST | `/api/admin/seed` | Refresh seed data into store |
| GET | `/api/booking-requests` | List all booking requests |
| POST | `/api/booking/request` | Submit a new booking request |
| POST | `/api/booking-requests/:id/status` | Approve/decline/request-info on a booking request |
| GET | `/api/appointments` | List all appointments |
| POST | `/api/appointments` | Create an appointment |
| POST | `/api/appointments/:id/status` | Update appointment status |
| GET | `/api/clients` | List all clients |
| POST | `/api/clients` | Create or update a client |
| DELETE | `/api/clients/:id` | Soft-delete a client |
| GET | `/api/services` | List all services |
| POST | `/api/services` | Create or update a service |
| DELETE | `/api/services/:id` | Soft-delete a service |
| POST | `/api/settings/salon` | Update salon settings |
| GET | `/api/messages/templates` | List message templates |
| POST | `/api/messages/send-test` | Send a test email |
| POST | `/api/calendar/connect` | Connect Google Calendar |
| GET | `/api/calendar/availability` | Fetch calendar availability |
| POST | `/api/calendar/create-event` | Create a Google Calendar event |
| POST | `/api/sheets/connect` | Connect Google Sheets |
| POST | `/api/sheets/sync-clients` | Sync clients to Google Sheets |
| POST | `/api/sheets/sync-appointments` | Sync appointments to Google Sheets |
| POST | `/api/sheets/sync-forecast` | Sync forecast to Google Sheets |
| GET | `/api/reports/monthly-income` | Monthly income report |
| GET | `/api/reports/traffic` | Traffic report |
| GET | `/api/reminders/due` | List due reminders |
| POST | `/api/reminders/send` | Send due reminders |
| GET | `/api/salon/bootstrap` | Bootstrap data for public page |

## Admin dashboard interactions

Every interactive element in `/studio-23-admin` is wired to a real API endpoint:

- **Add/edit/delete services** — modal form → `POST /api/services` / `DELETE /api/services/:id`
- **Add/edit clients** — modal form → `POST /api/clients`
- **Approve/decline/need-info on requests** — action buttons → `POST /api/booking-requests/:id/status`
- **Update appointment status** — completed/cancelled/no-show buttons → `POST /api/appointments/:id/status`
- **Sync to Google Calendar** — create event → `POST /api/calendar/create-event`
- **Connect Google Calendar** — OAuth flow stub → `POST /api/calendar/connect`
- **Connect Google Sheets** — OAuth flow stub → `POST /api/sheets/connect`
- **Sync to Google Sheets** — clients, appointments, forecast → respective sync endpoints
- **Edit/save message templates** — subject and body fields → `POST /api/messages/templates`
- **Send test email** — → `POST /api/messages/send-test`
- **Edit salon settings** — modal form → `POST /api/settings/salon`
- **Token management** — bearer token saved to localStorage per session

## Google integration setup

All three Google integrations (Calendar, Sheets, Gmail) use a mock-first pattern:

1. `POST /api/calendar/connect` → returns mock connection status; TODO: wire Google OAuth2
2. `POST /api/sheets/connect` → returns mock connection status; TODO: wire service-account or OAuth2
3. `POST /api/messages/send-test` → validates template and returns preview; TODO: wire Gmail OAuth2

To add real credentials:
- Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` in environment
- Add `GMAIL_SEND_SCOPE` and `GOOGLE_CALENDAR_SCOPES` as needed
- Replace mock returns with real OAuth2 flows and API calls
- Store tokens encrypted in `STUDIO23_ENCRYPTION_KEY` environment

## How to run locally

Zo manages the dev server automatically. The site runs at `http://localhost:51127` internally and is also available via the Zo preview iframe in the app.

To validate from terminal:
```bash
curl http://127.0.0.1:51127/api/health
curl http://127.0.0.1:51127/api/public/booking | python3 -m json.tool
curl http://127.0.0.1:51127/api/services -H "Authorization: Bearer studio23-dev-token"
```

## Seed and test the booking flow

```bash
# Clear and reseed
rm -f /home/workspace/studio-23-salon-os/data/studio23.sqlite

# Submit a booking request
curl -X POST http://127.0.0.1:51127/api/booking/request \
  -H "Content-Type: application/json" \
  -d '{
    "firstName":"Aaliyah","lastName":"Brooks",
    "phone":"6095558800","email":"aaliyah@studio23.com",
    "newOrReturning":"New","serviceId":"service_1",
    "preferredDate":"2026-06-15","preferredTime":"14:00",
    "serviceNotes":"Looking for a silk press",
    "allergies":"None","consentToReminders":true,"policyAcknowledged":true
  }'

# View requests
curl http://127.0.0.1:51127/api/booking-requests \
  -H "Authorization: Bearer studio23-dev-token"

# Approve request
curl -X POST http://127.0.0.1:51127/api/booking-requests/req_1/status \
  -H "Authorization: Bearer studio23-dev-token" \
  -H "Content-Type: application/json" \
  -d '{"status":"approved"}'
```

## Creating a new salon instance

To clone this system for another client:

1. Copy the project directory and rename it
2. Update `src/lib/studio23-data.ts`:
   - Change `DEMO_SALON_ID`, `DEMO_SALON_SLUG`
   - Update `demoSalon` with the new salon's name, address, contact
   - Update `demoClients`, `demoServices`, `demoStylists` with real data
   - Update `publicBookingData.gallery` with real photos
3. Update brand colors and logo in `demoSalon.brandColors` and `publicBookingData`
4. Set unique `ADMIN_TOKEN` in `.env`
5. Wire real Google OAuth credentials when the client is ready
6. Point the public booking route to the new salon's slug

## Production hardening needed

- Real Google OAuth2 for Calendar, Sheets, and Gmail
- Encrypted token storage (currently placeholder)
- Durable production database (SQLite → PostgreSQL or Supabase)
- Cron-backed reminder delivery
- Audit logging for appointment changes
- Role-based auth (owner vs. assistant staff)
- Tenant onboarding flow for SapLync to spin up new clients

## Tech stack

- **Frontend**: React 19, React Router 7, Tailwind CSS 4, Lucide icons, Radix UI primitives, Recharts
- **Backend**: Hono on Bun, bun:sqlite for local storage
- **Fonts**: DM Serif Display (headings) + DM Sans (body)
- **Theme**: Warm cream (#f6f0e8) background, deep brown (#2d241c) text, warm tan (#7f6a45) accent

## Design

The site uses a luxury salon aesthetic: soft cream backgrounds, editorial spacing, rounded-2xl cards, gold/tan accents. The public booking page features uploaded salon photography in a clean, trust-building layout. The admin dashboard is organized into nine sections with stat cards, data tables, modals, and a toast notification system.