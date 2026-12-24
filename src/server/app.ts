import { Hono } from "hono";
import type { AppointmentRecord, BookingRequestRecord } from "@/lib/studio23-types";
import { publicBookingData } from "@/lib/studio23-data";
import { createSupabaseForContext, getSessionUserId, requireStylistSession } from "@/server/auth";
import { getStore } from "@/server/db";
import { makeId } from "@/server/db/normalize";
import { getAppBaseUrl, getDefaultSalonSlug, isTestMode } from "@/server/env";
import { createManualPaymentAdapter } from "@/server/payments/manual-adapter";
import { checkBookingRateLimit } from "@/server/rate-limit";
import {
  appointmentStatusUpdateSchema,
  blockedTimeSchema,
  bookingRequestStatusSchema,
  clientUpsertSchema,
  loginSchema,
  markPaymentPaidSchema,
  messageTemplateSchema,
  parseJson,
  paymentSettingsSchema,
  publicBookingSchema,
  salonSettingsSchema,
  serviceUpsertSchema,
} from "@/server/validation/schemas";
import { demoGoogleCalendarConnection, demoGoogleSheetsConnection, demoMonthlyForecast, demoTrafficEvent } from "@/lib/studio23-data";
import type { PaymentRecord } from "@/server/db/store-types";
import { SupabaseStore } from "@/server/db/supabase-store";

const app = new Hono().basePath("/api");

async function defaultSalonId(store: ReturnType<typeof getStore>): Promise<string> {
  if (store instanceof SupabaseStore) {
    return store.resolveDefaultSalonId();
  }
  return (await store.getSalonBySlug(getDefaultSalonSlug()))?.id ?? "salon_studio23";
}

function appointmentFromRequest(
  request: BookingRequestRecord,
  salonId: string,
  serviceDurationMin: number,
  bufferMin: number,
): AppointmentRecord {
  const start = new Date(`${request.preferredDate}T${request.preferredTime}:00`);
  const end = new Date(start.getTime() + (serviceDurationMin + bufferMin) * 60_000);
  const now = new Date().toISOString();
  return {
    id: makeId("appt"),
    salonId,
    clientId: request.clientId,
    serviceId: request.serviceId,
    stylistId: null,
    requestedDateTime: start.toISOString(),
    confirmedStartTime: start.toISOString(),
    confirmedEndTime: end.toISOString(),
    status: "confirmed",
    googleCalendarEventId: null,
    notes: request.serviceNotes,
    internalNotes: request.allergies ? `Allergies: ${request.allergies}` : "",
    reminderStatus: "queued",
    createdAt: now,
    updatedAt: now,
  };
}

app.get("/health", (c) => c.json({ ok: true, project: "studio-23-salon-os", runtime: "vercel" }));

app.get("/public/booking", async (c) => {
  const store = getStore();
  const slug = c.req.query("slug") || getDefaultSalonSlug();
  const salon = await store.getSalonBySlug(slug);
  if (!salon) return c.json({ error: "Salon not found" }, 404);
  const snapshot = await store.snapshot(salon.id);
  const availability = store instanceof SupabaseStore
    ? store.getAvailabilityFromSnapshot(snapshot)
    : store.getAvailability(salon.id);
  return c.json({
    salon,
    services: snapshot.services.filter((s) => s.active && s.onlineBookingEnabled),
    availability,
    policy: snapshot.policies,
    gallery: publicBookingData.gallery,
  });
});

app.get("/salon/bootstrap", async (c) => {
  const store = getStore();
  const slug = c.req.query("slug") || getDefaultSalonSlug();
  const salon = await store.getSalonBySlug(slug);
  if (!salon) return c.json({ error: "Salon not found" }, 404);
  const snapshot = await store.snapshot(salon.id);
  const availability = store instanceof SupabaseStore
    ? store.getAvailabilityFromSnapshot(snapshot)
    : store.getAvailability(salon.id);
  return c.json({
    salon,
    availability,
    services: snapshot.services.filter((s) => s.active && s.onlineBookingEnabled),
  });
});

app.post("/auth/login", async (c) => {
  const parsed = parseJson(loginSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  if (isTestMode()) {
    c.header(
      "Set-Cookie",
      "studio23-test-session=1; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600",
    );
    return c.json({ ok: true, user: { email: parsed.data.email } });
  }
  const supabase = createSupabaseForContext(c);
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return c.json({ error: error.message }, 401);
  const store = getStore();
  if (store instanceof SupabaseStore && data.user) {
    const salonId = await store.resolveDefaultSalonId();
    await store.linkStylistAuthUser(salonId, parsed.data.email, data.user.id);
  }
  return c.json({ ok: true, user: { email: data.user?.email } });
});

app.post("/auth/logout", async (c) => {
  if (isTestMode()) {
    c.header(
      "Set-Cookie",
      "studio23-test-session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    );
  } else {
    const supabase = createSupabaseForContext(c);
    await supabase.auth.signOut();
  }
  return c.json({ ok: true });
});

app.get("/auth/session", async (c) => {
  const userId = await getSessionUserId(c);
  if (!userId) return c.json({ authenticated: false }, 401);
  return c.json({ authenticated: true, userId });
});

app.get("/admin/bootstrap", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({
    ok: true,
    salon: snapshot.salon,
    services: snapshot.services,
    clients: snapshot.clients,
    appointments: snapshot.appointments,
    bookingRequests: snapshot.bookingRequests,
    policies: snapshot.policies,
    messageTemplates: snapshot.messageTemplates,
    reminders: [],
    summary: snapshot.summary,
    forecast: demoMonthlyForecast,
    traffic: demoTrafficEvent,
    googleCalendarConnection: demoGoogleCalendarConnection,
    googleSheetsConnection: demoGoogleSheetsConnection,
    payments: snapshot.payments,
    paymentSettings: snapshot.paymentSettings,
    bookingUrl: `${getAppBaseUrl()}/${snapshot.salon.bookingPageSlug}`,
  });
});

app.post("/booking/request", async (c) => {
  const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rate = await checkBookingRateLimit(`booking:${ip}`);
  if (!rate.allowed) {
    return c.json({ error: "Too many booking attempts. Please try again later." }, 429);
  }

  const parsed = parseJson(publicBookingSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  if (parsed.data.website) return c.json({ ok: true, requestId: "ignored" });

  const store = getStore();
  const salonId = await defaultSalonId(store);
  const snapshot = await store.snapshot(salonId);
  const service = snapshot.services.find((s) => s.id === parsed.data.serviceId && s.active);
  if (!service) return c.json({ error: "Selected service not found" }, 404);

  const slotCheck = await store.validateSlot(
    salonId,
    service.id,
    parsed.data.preferredDate,
    parsed.data.preferredTime,
  );
  if (!slotCheck.ok) return c.json({ error: slotCheck.error ?? "Invalid time" }, 400);

  const notes = [parsed.data.serviceNotes, parsed.data.allergies ? `Allergies: ${parsed.data.allergies}` : ""]
    .filter(Boolean)
    .join("\n");
  const client = await store.findOrCreateClient({
    salonId,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    newOrReturning: parsed.data.newOrReturning,
    notes,
    consentToMessages: parsed.data.consentToReminders,
  });

  const now = new Date().toISOString();
  const request: BookingRequestRecord = {
    id: makeId("req"),
    salonId,
    clientId: client.id,
    serviceId: service.id,
    preferredDate: parsed.data.preferredDate,
    preferredTime: parsed.data.preferredTime,
    status: snapshot.salon.bookingMode === "direct" ? "approved" : "new",
    notes: parsed.data.serviceNotes,
    serviceNotes: parsed.data.serviceNotes,
    allergies: parsed.data.allergies,
    consentToReminders: parsed.data.consentToReminders,
    policyAcknowledged: true,
    createdAt: now,
    updatedAt: now,
  };
  await store.upsertBookingRequest(request);

  if (request.status === "approved") {
    const appointment = appointmentFromRequest(request, salonId, service.durationMinutes, service.bufferMinutes);
    await store.upsertAppointment(appointment);
  }

  return c.json({ ok: true, mode: snapshot.salon.bookingMode, requestId: request.id });
});

app.get("/booking-requests", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ bookingRequests: snapshot.bookingRequests });
});

app.post("/booking-requests/:id/status", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;

  const parsed = parseJson(bookingRequestStatusSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);

  const id = c.req.param("id");
  const snapshot = await store.snapshot(salonId);
  const req = snapshot.bookingRequests.find((item) => item.id === id);
  if (!req) return c.json({ error: "Request not found" }, 404);

  const updated: BookingRequestRecord = {
    ...req,
    status: parsed.data.status,
    updatedAt: new Date().toISOString(),
  };
  await store.upsertBookingRequest(updated);

  if (parsed.data.status === "approved") {
    const service = snapshot.services.find((s) => s.id === req.serviceId);
    if (!service) return c.json({ error: "Service missing for request" }, 400);
    const slotCheck = await store.validateSlot(salonId, service.id, req.preferredDate, req.preferredTime);
    if (!slotCheck.ok) return c.json({ error: slotCheck.error ?? "Time conflict" }, 409);

    const appointment = appointmentFromRequest(updated, salonId, service.durationMinutes, service.bufferMinutes);
    await store.upsertAppointment(appointment);

    if (service.depositAmount > 0) {
      const manual = createManualPaymentAdapter({
        url: snapshot.paymentSettings.manualPaymentUrl,
        label: snapshot.paymentSettings.manualPaymentLabel,
        instructions: snapshot.paymentSettings.manualPaymentInstructions,
      });
      const checkout = await manual.createCheckout({
        salonId,
        appointmentId: appointment.id,
        bookingId: req.id,
        clientId: req.clientId,
        amountCents: Math.round(service.depositAmount * 100),
        currency: "USD",
        paymentType: "deposit",
        successUrl: `${getAppBaseUrl()}/${snapshot.salon.bookingPageSlug}`,
        cancelUrl: `${getAppBaseUrl()}/${snapshot.salon.bookingPageSlug}`,
      });
      const payment: PaymentRecord = {
        id: makeId("pay"),
        salonId,
        bookingId: req.id,
        appointmentId: appointment.id,
        clientId: req.clientId,
        amountCents: Math.round(service.depositAmount * 100),
        currency: "USD",
        paymentType: "deposit",
        provider: "manual_link",
        status: checkout.checkoutUrl ? "pending" : "unpaid",
        checkoutUrl: checkout.checkoutUrl,
        externalId: null,
        paidAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await store.createPayment(payment);
    }
  }

  return c.json({ ok: true, request: updated });
});

app.get("/appointments", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ appointments: snapshot.appointments });
});

app.post("/appointments/:id/status", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(appointmentStatusUpdateSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const id = c.req.param("id");
  const snapshot = await store.snapshot(salonId);
  const appointment = snapshot.appointments.find((a) => a.id === id);
  if (!appointment) return c.json({ error: "Appointment not found" }, 404);
  const updated = { ...appointment, status: parsed.data.status, updatedAt: new Date().toISOString() };
  await store.upsertAppointment(updated);
  return c.json({ ok: true, appointment: updated });
});

app.get("/clients", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ clients: snapshot.clients });
});

app.delete("/clients/:id", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const ok = await store.archiveClient(salonId, c.req.param("id"));
  if (!ok) return c.json({ error: "Client not found" }, 404);
  return c.json({ ok: true });
});

app.post("/clients", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(clientUpsertSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const now = new Date().toISOString();
  const client = await store.findOrCreateClient({
    salonId,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    newOrReturning: parsed.data.newOrReturning ?? "New",
    notes: parsed.data.notes ?? "",
    consentToMessages: parsed.data.consentToMessages ?? false,
  });
  return c.json({ ok: true, client: { ...client, updatedAt: now } });
});

app.get("/services", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ services: snapshot.services });
});

app.post("/services", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(serviceUpsertSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const now = new Date().toISOString();
  const service = await store.upsertService({
    id: parsed.data.id ?? makeId("service"),
    salonId,
    name: parsed.data.name,
    category: parsed.data.category ?? "General",
    description: parsed.data.description ?? "",
    price: parsed.data.price,
    depositAmount: parsed.data.depositAmount,
    durationMinutes: parsed.data.durationMinutes,
    bufferMinutes: parsed.data.bufferMinutes,
    prepInstructions: parsed.data.prepInstructions ?? "",
    consultationRequired: parsed.data.consultationRequired ?? false,
    onlineBookingEnabled: parsed.data.onlineBookingEnabled ?? true,
    active: parsed.data.active ?? true,
    createdAt: now,
    updatedAt: now,
  });
  return c.json({ ok: true, service });
});

app.delete("/services/:id", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  const svc = snapshot.services.find((s) => s.id === c.req.param("id"));
  if (!svc) return c.json({ error: "Service not found" }, 404);
  await store.upsertService({ ...svc, active: false, updatedAt: new Date().toISOString() });
  return c.json({ ok: true });
});

app.get("/settings/salon", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({
    salon: snapshot.salon,
    policy: snapshot.policies,
    templates: snapshot.messageTemplates,
    paymentSettings: snapshot.paymentSettings,
  });
});

app.post("/settings/salon", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(salonSettingsSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const updated =
    store instanceof SupabaseStore
      ? await store.updateSalon(salonId, parsed.data as Partial<import("@/lib/studio23-types").SalonRecord>)
      : await store.updateSalon(parsed.data as Partial<import("@/lib/studio23-types").SalonRecord>);
  return c.json({ ok: true, salon: updated });
});

app.post("/settings/payments", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(paymentSettingsSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const updated =
    store instanceof SupabaseStore
      ? await store.updatePaymentSettings(salonId, parsed.data)
      : await store.updatePaymentSettings(parsed.data);
  return c.json({ ok: true, paymentSettings: updated });
});

app.get("/messages/templates", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ templates: snapshot.messageTemplates });
});

app.post("/messages/templates", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(messageTemplateSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const now = new Date().toISOString();
  const template = await store.upsertMessageTemplate({
    id: parsed.data.id ?? makeId("tpl"),
    salonId,
    type: parsed.data.type,
    subject: parsed.data.subject,
    body: parsed.data.body,
    active: parsed.data.active ?? true,
    updatedAt: now,
  });
  return c.json({ ok: true, template });
});

app.post("/payments/:id/mark-paid", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const paymentId = c.req.param("id");
  const parsed = parseJson(markPaymentPaidSchema, { paymentId });
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  const updated = await store.updatePayment(salonId, paymentId, {
    status: "paid",
    paidAt: new Date().toISOString(),
  });
  if (!updated) return c.json({ error: "Payment not found" }, 404);
  return c.json({ ok: true, payment: updated });
});

app.post("/calendar/blocks", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const parsed = parseJson(blockedTimeSchema, await c.req.json());
  if (!parsed.ok) return c.json({ error: parsed.error }, 400);
  if (store instanceof SupabaseStore) {
    const { getSupabaseAdmin } = await import("@/server/db/supabase-client");
    const { error } = await getSupabaseAdmin().from("blocked_times").insert({
      id: makeId("block"),
      salon_id: salonId,
      block_date: parsed.data.blockDate ?? null,
      day_of_week: parsed.data.dayOfWeek ?? null,
      start_time: parsed.data.startTime,
      end_time: parsed.data.endTime,
      reason: parsed.data.reason ?? "Blocked",
    });
    if (error) return c.json({ error: error.message }, 500);
  } else {
    store.blockedTimes.push({
      blockDate: parsed.data.blockDate ?? null,
      dayOfWeek: parsed.data.dayOfWeek ?? null,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      reason: parsed.data.reason ?? "Blocked",
    });
  }
  return c.json({ ok: true });
});

app.get("/calendar/availability", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  const availability =
    store instanceof SupabaseStore
      ? store.getAvailabilityFromSnapshot(snapshot)
      : store.getAvailability(salonId);
  return c.json({ availability, rules: snapshot.salon.scheduleSettings });
});

app.post("/payments/webhook/:provider", async (c) => {
  const provider = c.req.param("provider");
  const rawBody = await c.req.text();
  const { stripeAdapter, squareAdapter, paypalAdapter } = await import("@/server/payments/stub-adapters");
  const adapter =
    provider === "stripe" ? stripeAdapter : provider === "square" ? squareAdapter : paypalAdapter;
  const result = await adapter.verifyWebhook(c.req.raw.headers, rawBody);
  if (!result.ok) return c.json({ error: "Invalid webhook" }, 400);
  return c.json({ ok: true, eventId: result.eventId ?? null });
});

// Stubs preserved for admin UI
app.post("/messages/send-test", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ ok: true, messageId: makeId("msg"), todo: "Connect email provider later." });
});

app.post("/calendar/connect", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ ok: true, todo: "Google Calendar OAuth coming soon." });
});

app.post("/calendar/create-event", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ ok: true, eventId: makeId("gcal"), todo: "Google Calendar sync coming soon." });
});

app.post("/sheets/connect", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ ok: true, todo: "Google Sheets sync coming soon." });
});

app.post("/sheets/sync-clients", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ ok: true, rows: snapshot.clients.length, todo: "Sheets sync coming soon." });
});

app.post("/sheets/sync-appointments", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ ok: true, rows: snapshot.appointments.length, todo: "Sheets sync coming soon." });
});

app.post("/sheets/sync-forecast", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ ok: true, todo: "Sheets sync coming soon." });
});

app.get("/reports/monthly-income", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  const snapshot = await store.snapshot(salonId);
  return c.json({ forecast: demoMonthlyForecast, paymentLogs: snapshot.payments });
});

app.get("/reports/traffic", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ traffic: demoTrafficEvent });
});

app.get("/reminders/due", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ reminders: [] });
});

app.post("/reminders/send", async (c) => {
  const store = getStore();
  const salonId = await defaultSalonId(store);
  const guard = await requireStylistSession(c, salonId);
  if (guard) return guard;
  return c.json({ ok: true, sent: 0, todo: "Reminder delivery coming soon." });
});

export { app };