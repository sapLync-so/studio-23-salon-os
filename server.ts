import { serveStatic } from "hono/bun";
import type { ViteDevServer } from "vite";
import { createServer as createViteServer } from "vite";
import { Hono } from "hono";
import config from "./zosite.json";
import { studio23Store } from "./src/lib/studio23-storage";
import type {
  BookingRequestInput,
  BookingRequestRecord,
  ClientRecord,
  GoogleCalendarConnectionRecord,
  GoogleSheetsConnectionRecord,
  IntegrationConnectionRecord,
  MessageTemplateRecord,
  MonthlyForecastRecord,
  PaymentLogRecord,
  PolicyRecord,
  ReminderQueueRecord,
  SalonRecord,
  ServiceRecord,
  StylistRecord,
  TrafficEventRecord,
} from "./src/lib/studio23-types";

// AI agents: read README.md for navigation and contribution guidance.
type Mode = "development" | "production";
const app = new Hono();
const mode: Mode = process.env.NODE_ENV === "production" ? "production" : "development";
const DEFAULT_SALON_ID = "salon_studio23";
const ADMIN_TOKEN = process.env.STUDIO23_ADMIN_TOKEN ?? "studio23-dev-token";

function requireAdmin(c: Parameters<Parameters<Hono["use"]>[1]>[0]) {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : c.req.query("token") ?? "";
  if (token && token === ADMIN_TOKEN) return true;
  return false;
}

function unauthorized() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

function getSnapshot() {
  return studio23Store.snapshot();
}

function makeId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
}

function hydrateClient(input: BookingRequestInput): ClientRecord {
  const now = new Date().toISOString();
  return {
    id: makeId("client"),
    salonId: DEFAULT_SALON_ID,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    newOrReturning: input.newOrReturning,
    notes: [input.serviceNotes, input.allergies ? `Allergies: ${input.allergies}` : ""].filter(Boolean).join("\n"),
    consentToMessages: input.consentToReminders,
    preferredServices: [],
    lastAppointmentAt: null,
    rebookingStatus: "New lead",
    createdAt: now,
    updatedAt: now,
  };
}

app.get("/api/health", (c) => c.json({ ok: true, project: "studio-23-salon-os" }));
app.get("/api/public/booking", (c) => c.json(studio23Store.getPublicBookingData()));
app.get("/api/admin/seed", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json(getSnapshot());
});
app.post("/api/admin/seed", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  studio23Store.setSeedData();
  return c.json({ ok: true });
});
app.get("/api/admin/summary", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const snapshot = getSnapshot();
  return c.json({
    salon: snapshot.salon,
    summary: snapshot.summary,
    forecast: snapshot.forecast,
    traffic: snapshot.traffic,
    googleCalendarConnection: snapshot.googleCalendarConnection,
    googleSheetsConnection: snapshot.googleSheetsConnection,
    reminders: snapshot.reminders,
  });
});
app.get("/api/booking-requests", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ bookingRequests: getSnapshot().bookingRequests });
});
app.post("/api/booking/request", async (c) => {
  const body = (await c.req.json()) as BookingRequestInput;
  if (!body.firstName || !body.lastName || !body.email || !body.phone || !body.serviceId || !body.preferredDate || !body.preferredTime) return c.json({ error: "Missing booking request fields" }, 400);
  if (!body.policyAcknowledged) return c.json({ error: "Policy acknowledgement is required" }, 400);

  const snapshot = getSnapshot();
  const service = snapshot.services.find((item) => item.id === body.serviceId);
  if (!service) return c.json({ error: "Selected service not found" }, 404);

  const client = studio23Store.upsertClient(hydrateClient(body));
  const request: BookingRequestRecord = {
    id: makeId("req"),
    salonId: DEFAULT_SALON_ID,
    clientId: client.id,
    serviceId: service.id,
    preferredDate: body.preferredDate,
    preferredTime: body.preferredTime,
    status: snapshot.salon.bookingMode === "request" ? "new" : "approved",
    notes: body.serviceNotes,
    serviceNotes: body.serviceNotes,
    allergies: body.allergies,
    consentToReminders: body.consentToReminders,
    policyAcknowledged: body.policyAcknowledged,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  studio23Store.upsertBookingRequest(request);

  return c.json({ ok: true, mode: snapshot.salon.bookingMode, requestId: request.id });
});
app.post("/api/booking-requests/:id/status", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const id = c.req.param("id");
  const body = await c.req.json();
  const snapshot = getSnapshot();
  const req = snapshot.bookingRequests.find((item) => item.id === id);
  if (!req) return c.json({ error: "Request not found" }, 404);
  const updated = { ...req, status: body.status ?? req.status, updatedAt: new Date().toISOString() };
  studio23Store.upsertBookingRequest(updated);
  return c.json({ ok: true, request: updated });
});

app.get("/api/appointments", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ appointments: studio23Store.listAppointments(DEFAULT_SALON_ID) });
});
app.post("/api/appointments", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const body = await c.req.json();
  const now = new Date().toISOString();
  const appointment = {
    id: makeId("appt"),
    salonId: DEFAULT_SALON_ID,
    clientId: body.clientId,
    serviceId: body.serviceId,
    stylistId: body.stylistId ?? null,
    requestedDateTime: body.requestedDateTime,
    confirmedStartTime: body.confirmedStartTime ?? null,
    confirmedEndTime: body.confirmedEndTime ?? null,
    status: body.status ?? "pending",
    googleCalendarEventId: body.googleCalendarEventId ?? null,
    notes: body.notes ?? "",
    internalNotes: body.internalNotes ?? "",
    reminderStatus: body.reminderStatus ?? "queued",
    createdAt: now,
    updatedAt: now,
  };
  studio23Store.upsertAppointment(appointment);
  return c.json({ ok: true, appointment });
});
app.post("/api/appointments/:id/status", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const snapshot = getSnapshot();
  const id = c.req.param("id");
  const appointment = snapshot.appointments.find((item) => item.id === id);
  if (!appointment) return c.json({ error: "Appointment not found" }, 404);
  const body = await c.req.json();
  const updated = { ...appointment, status: body.status ?? appointment.status, updatedAt: new Date().toISOString() };
  studio23Store.upsertAppointment(updated);
  return c.json({ ok: true, appointment: updated });
});
app.get("/api/clients", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ clients: studio23Store.listClients(DEFAULT_SALON_ID) });
});
app.delete("/api/clients/:id", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const id = c.req.param("id");
  const snapshot = getSnapshot();
  const cl = snapshot.clients.find((item) => item.id === id);
  if (!cl) return c.json({ error: "Client not found" }, 404);
  // For now, just return ok - full deletion needs care with appointment history
  return c.json({ ok: true });
});

app.post("/api/clients", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const body = await c.req.json();
  const now = new Date().toISOString();
  const client: ClientRecord = {
    id: body.id ?? makeId("client"),
    salonId: DEFAULT_SALON_ID,
    firstName: body.firstName ?? "",
    lastName: body.lastName ?? "",
    email: body.email ?? "",
    phone: body.phone ?? "",
    newOrReturning: body.newOrReturning ?? "New",
    notes: body.notes ?? "",
    consentToMessages: body.consentToMessages ?? false,
    preferredServices: body.preferredServices ?? [],
    lastAppointmentAt: body.lastAppointmentAt ?? null,
    rebookingStatus: body.rebookingStatus ?? "New lead",
    createdAt: body.createdAt ?? now,
    updatedAt: now,
  };
  studio23Store.upsertClient(client);
  return c.json({ ok: true, client });
});
app.get("/api/services", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ services: studio23Store.listServices(DEFAULT_SALON_ID) });
});
app.delete("/api/services/:id", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const id = c.req.param("id");
  // Soft-delete by marking inactive (or implement hard delete if needed)
  const snapshot = getSnapshot();
  const svc = snapshot.services.find((item) => item.id === id);
  if (!svc) return c.json({ error: "Service not found" }, 404);
  const updated = { ...svc, active: false, updatedAt: new Date().toISOString() };
  studio23Store.upsertService(updated);
  return c.json({ ok: true });
});

app.post("/api/services", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const body = await c.req.json();
  const now = new Date().toISOString();
  const service: ServiceRecord = {
    id: body.id ?? makeId("service"),
    salonId: DEFAULT_SALON_ID,
    name: body.name ?? "",
    category: body.category ?? "General",
    description: body.description ?? "",
    price: Number(body.price ?? 0),
    depositAmount: Number(body.depositAmount ?? 0),
    durationMinutes: Number(body.durationMinutes ?? 60),
    bufferMinutes: Number(body.bufferMinutes ?? 0),
    prepInstructions: body.prepInstructions ?? "",
    consultationRequired: Boolean(body.consultationRequired),
    onlineBookingEnabled: body.onlineBookingEnabled ?? true,
    active: body.active ?? true,
    createdAt: body.createdAt ?? now,
    updatedAt: now,
  };
  studio23Store.upsertService(service);
  return c.json({ ok: true, service });
});
app.get("/api/settings/salon", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const snapshot = getSnapshot();
  return c.json({ salon: snapshot.salon, policy: snapshot.policies, templates: snapshot.messageTemplates, connections: snapshot.connections });
});
app.post("/api/settings/salon", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const body = await c.req.json();
  const updated = studio23Store.updateSalon(body as Partial<SalonRecord>);
  return c.json({ ok: true, salon: updated });
});
app.get("/api/messages/templates", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ templates: getSnapshot().messageTemplates });
});
app.post("/api/messages/send-test", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const body = await c.req.json();
  return c.json({ ok: true, messageId: makeId("msg"), to: body.to, subject: body.subject, preview: body.body, todo: "Send this through Gmail OAuth later." });
});
app.post("/api/calendar/connect", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ ok: true, connection: getSnapshot().googleCalendarConnection, todo: "Start Google Calendar OAuth here." });
});
app.get("/api/calendar/availability", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ availability: studio23Store.getPublicBookingData().availability, rules: getSnapshot().salon.scheduleSettings });
});
app.post("/api/calendar/create-event", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const body = await c.req.json();
  return c.json({ ok: true, eventId: makeId("gcal"), summary: body.summary ?? "Studio 23 appointment", todo: "Create Google Calendar event here." });
});
app.post("/api/sheets/connect", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ ok: true, connection: getSnapshot().googleSheetsConnection, todo: "Start Google Sheets OAuth or service-account flow here." });
});
app.post("/api/sheets/sync-clients", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ ok: true, sheet: "Client Log Sheet", rows: getSnapshot().clients.length, todo: "Push client records to the configured spreadsheet." });
});
app.post("/api/sheets/sync-appointments", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ ok: true, sheet: "Appointment Log Sheet", rows: getSnapshot().appointments.length, todo: "Push appointment records to the configured spreadsheet." });
});
app.post("/api/sheets/sync-forecast", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ ok: true, sheet: "Monthly Forecast Sheet", month: getSnapshot().forecast.month, todo: "Push forecast rows to the configured spreadsheet." });
});
app.get("/api/reports/monthly-income", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ forecast: getSnapshot().forecast, paymentLogs: getSnapshot().paymentLogs });
});
app.get("/api/reports/traffic", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ traffic: getSnapshot().traffic });
});
app.get("/api/reminders/due", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  return c.json({ reminders: studio23Store.listReminders(DEFAULT_SALON_ID).filter((item) => item.status === "queued") });
});
app.post("/api/reminders/send", async (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const due = studio23Store.listReminders(DEFAULT_SALON_ID).filter((item) => item.status === "queued");
  return c.json({ ok: true, sent: due.length, reminders: due, todo: "Connect cron or admin-triggered sending later." });
});
app.get("/api/salon/bootstrap", (c) => {
  return c.json({ salon: getSnapshot().salon, availability: studio23Store.getPublicBookingData().availability, services: studio23Store.listServices(DEFAULT_SALON_ID) });
});

if (mode === "production") {
  configureProduction(app);
} else {
  await configureDevelopment(app);
}

const port = process.env.PORT ? parseInt(process.env.PORT, 10) : mode === "production" ? (config.publish?.published_port ?? config.local_port) : config.local_port;
export default { fetch: app.fetch, port, idleTimeout: 255 };

function configureProduction(app: Hono) {
  app.use("/assets/*", serveStatic({ root: "./dist" }));
  app.get("/favicon.ico", (c) => c.redirect("/favicon.svg", 302));
  app.use(async (c, next) => {
    if (c.req.method !== "GET") return next();
    const path = c.req.path;
    if (path.startsWith("/api/") || path.startsWith("/assets/")) return next();
    const file = Bun.file(`./dist${path}`);
    if (await file.exists()) {
      const stat = await file.stat();
      if (stat && !stat.isDirectory()) return new Response(file);
    }
    return serveStatic({ path: "./dist/index.html" })(c, next);
  });
}

async function configureDevelopment(app: Hono): Promise<ViteDevServer> {
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });

  app.use("*", async (c, next) => {
    if (c.req.path.startsWith("/api/")) return next();
    if (c.req.path === "/favicon.ico") return c.redirect("/favicon.svg", 302);

    const url = c.req.path;
    try {
      if (url === "/" || url === "/index.html") {
        let template = await Bun.file("./index.html").text();
        template = await vite.transformIndexHtml(url, template);
        return c.html(template, { headers: { "Cache-Control": "no-store, must-revalidate" } });
      }

      const publicFile = Bun.file(`./public${url}`);
      if (await publicFile.exists()) {
        const stat = await publicFile.stat();
        if (stat && !stat.isDirectory()) {
          return new Response(publicFile, { headers: { "Cache-Control": "no-store, must-revalidate" } });
        }
      }

      let result;
      try {
        result = await vite.transformRequest(url);
      } catch {
        result = null;
      }

      if (result) {
        return new Response(result.code, {
          headers: {
            "Content-Type": "application/javascript",
            "Cache-Control": "no-store, must-revalidate",
          },
        });
      }

      let template = await Bun.file("./index.html").text();
      template = await vite.transformIndexHtml("/", template);
      return c.html(template, { headers: { "Cache-Control": "no-store, must-revalidate" } });
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      console.error(error);
      return c.text("Internal Server Error", 500);
    }
  });

  return vite;
}

app.get("/api/admin/bootstrap", (c) => {
  if (!requireAdmin(c)) return unauthorized();
  const snapshot = getSnapshot();
  return c.json({
    ok: true,
    salon: snapshot.salon,
    services: snapshot.services,
    clients: snapshot.clients,
    appointments: snapshot.appointments,
    bookingRequests: snapshot.bookingRequests,
    policies: snapshot.policies,
    messageTemplates: snapshot.messageTemplates,
    reminders: snapshot.reminders,
    summary: snapshot.summary,
    forecast: snapshot.forecast,
    traffic: snapshot.traffic,
    googleCalendarConnection: snapshot.googleCalendarConnection,
    googleSheetsConnection: snapshot.googleSheetsConnection,
  });
});
