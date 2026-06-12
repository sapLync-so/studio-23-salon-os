import { mkdirSync } from "node:fs";
import { Database } from "bun:sqlite";
import type {
  AppointmentRecord,
  BookingRequestRecord,
  ClientRecord,
  DashboardSummary,
  IntegrationConnectionRecord,
  MessageTemplateRecord,
  PolicyRecord,
  ReminderQueueRecord,
  SalonRecord,
  ServiceRecord,
  StylistRecord,
} from "./studio23-types";
import {
  demoAppointments,
  demoBookingRequests,
  demoClients,
  demoConnections,
  demoDashboardSummary,
  demoGoogleCalendarConnection,
  demoGoogleSheetsConnection,
  demoMessageTemplates,
  demoMonthlyForecast,
  demoPaymentLogs,
  demoPolicies,
  demoSalon,
  demoServices,
  demoReminders,
  demoStylists,
  demoTrafficEvent,
  publicBookingData,
} from "./studio23-data";

const DATA_DIR = "/home/workspace/studio-23-salon-os/data";
const DB_PATH = `${DATA_DIR}/studio23.sqlite`;
const USE_MOCK_ONLY = process.env.STUDIO23_DISABLE_SQLITE === "1";

export interface StoreSnapshot {
  salon: SalonRecord;
  services: ServiceRecord[];
  stylists: StylistRecord[];
  clients: ClientRecord[];
  appointments: AppointmentRecord[];
  bookingRequests: BookingRequestRecord[];
  policies: PolicyRecord;
  messageTemplates: MessageTemplateRecord[];
  connections: IntegrationConnectionRecord[];
  reminders: ReminderQueueRecord[];
  summary: DashboardSummary;
  forecast: typeof demoMonthlyForecast;
  traffic: typeof demoTrafficEvent;
  paymentLogs: typeof demoPaymentLogs;
  googleCalendarConnection: typeof demoGoogleCalendarConnection;
  googleSheetsConnection: typeof demoGoogleSheetsConnection;
}

function withIds<T extends { salonId: string }>(items: T[], salonId: string): T[] {
  return items.filter((item) => item.salonId === salonId);
}

function openDb() {
  mkdirSync(DATA_DIR, { recursive: true });
  return new Database(DB_PATH, { create: true });
}

function ensureTables(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS salon_settings (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS booking_requests (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS integrations (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS message_templates (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      salonId TEXT NOT NULL,
      payload TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
}

function loadSnapshot(): StoreSnapshot {
  if (USE_MOCK_ONLY) {
    return {
      salon: demoSalon,
      services: demoServices,
      stylists: demoStylists,
      clients: demoClients,
      appointments: demoAppointments,
      bookingRequests: demoBookingRequests,
      policies: demoPolicies,
      messageTemplates: demoMessageTemplates,
      connections: demoConnections,
      reminders: demoReminders,
      summary: demoDashboardSummary,
      forecast: demoMonthlyForecast,
      traffic: demoTrafficEvent,
      paymentLogs: demoPaymentLogs,
      googleCalendarConnection: demoGoogleCalendarConnection,
      googleSheetsConnection: demoGoogleSheetsConnection,
    };
  }

  const db = openDb();
  ensureTables(db);

  const salonRow = db.query(`SELECT payload FROM salon_settings WHERE id = ?`).get(demoSalon.id) as { payload: string } | undefined;
  const clients = (db.query(`SELECT payload FROM clients WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as ClientRecord);
  const services = (db.query(`SELECT payload FROM services WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as ServiceRecord);
  const appointments = (db.query(`SELECT payload FROM appointments WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as AppointmentRecord);
  const bookingRequests = (db.query(`SELECT payload FROM booking_requests WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as BookingRequestRecord);
  const policyRow = db.query(`SELECT payload FROM policies WHERE salonId = ?`).get(demoSalon.id) as { payload: string } | undefined;
  const templates = (db.query(`SELECT payload FROM message_templates WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as MessageTemplateRecord);
  const connections = (db.query(`SELECT payload FROM integrations WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as IntegrationConnectionRecord);
  const reminders = (db.query(`SELECT payload FROM reminders WHERE salonId = ? ORDER BY updatedAt DESC`).all(demoSalon.id) as { payload: string }[]).map((row) => JSON.parse(row.payload) as ReminderQueueRecord);

  db.close();

  const salon = salonRow ? (JSON.parse(salonRow.payload) as SalonRecord) : demoSalon;
  const policy = policyRow ? (JSON.parse(policyRow.payload) as PolicyRecord) : demoPolicies;
  return {
    salon,
    services: services.length ? services : demoServices,
    stylists: demoStylists,
    clients: clients.length ? clients : demoClients,
    appointments: appointments.length ? appointments : demoAppointments,
    bookingRequests: bookingRequests.length ? bookingRequests : demoBookingRequests,
    policies: policy,
    messageTemplates: templates.length ? templates : demoMessageTemplates,
    connections: connections.length ? connections : demoConnections,
    reminders: reminders.length ? reminders : demoReminders,
    summary: computeSummary(
      salon,
      clients.length ? clients : demoClients,
      appointments.length ? appointments : demoAppointments,
      bookingRequests.length ? bookingRequests : demoBookingRequests,
      reminders.length ? reminders : demoReminders,
    ),
    forecast: demoMonthlyForecast,
    traffic: demoTrafficEvent,
    paymentLogs: demoPaymentLogs,
    googleCalendarConnection: demoGoogleCalendarConnection,
    googleSheetsConnection: demoGoogleSheetsConnection,
  };
}

function saveRow(table: string, salonId: string, id: string, payload: unknown, updatedAt: string) {
  const db = openDb();
  ensureTables(db);
  db.query(`DELETE FROM ${table} WHERE id = ?`).run(id);
  db.query(`INSERT INTO ${table} (id, salonId, payload, updatedAt) VALUES (?, ?, ?, ?)`)
    .run(id, salonId, JSON.stringify(payload), updatedAt);
  db.close();
}

function computeSummary(
  salon: SalonRecord,
  clients: ClientRecord[],
  appointments: AppointmentRecord[],
  bookingRequests: BookingRequestRecord[],
  reminders: ReminderQueueRecord[],
): DashboardSummary {
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = appointments.filter((item) => item.requestedDateTime.startsWith(today) || item.confirmedStartTime?.startsWith(today)).length;
  const upcomingCount = appointments.filter((item) => item.status === "confirmed" || item.status === "pending").length;
  const pendingRequestsCount = bookingRequests.filter((item) => item.status === "new").length;
  const reminderCount = reminders.filter((item) => item.status === "queued").length;
  return {
    todayCount,
    upcomingCount,
    pendingRequestsCount,
    clientCount: clients.length,
    reminderCount,
    revenueEstimate: appointments.reduce((sum, appt) => sum + (appt.status === "confirmed" || appt.status === "completed" ? 125 : 0), 0) || demoDashboardSummary.revenueEstimate,
  };
}

export const studio23Store = {
  snapshot(): StoreSnapshot {
    return loadSnapshot();
  },
  getPublicBookingData() {
    const snapshot = loadSnapshot();
    return {
      ...publicBookingData,
      salon: snapshot.salon,
      services: snapshot.services,
      policy: snapshot.policies,
    };
  },
  updateSalon(partial: Partial<SalonRecord>) {
    const snapshot = loadSnapshot();
    const updated: SalonRecord = {
      ...snapshot.salon,
      ...partial,
      scheduleSettings: {
        ...snapshot.salon.scheduleSettings,
        ...(partial.scheduleSettings ?? {}),
      },
      brandColors: {
        ...snapshot.salon.brandColors,
        ...(partial.brandColors ?? {}),
      },
      updatedAt: new Date().toISOString(),
    };
    saveRow("salon_settings", updated.id, updated.id, updated, updated.updatedAt);
    return updated;
  },
  upsertClient(client: ClientRecord) {
    saveRow("clients", client.salonId, client.id, client, client.updatedAt);
    return client;
  },
  listClients(salonId = demoSalon.id) {
    return withIds(loadSnapshot().clients, salonId);
  },
  listServices(salonId = demoSalon.id) {
    return withIds(loadSnapshot().services, salonId);
  },
  upsertService(service: ServiceRecord) {
    saveRow("services", service.salonId, service.id, service, service.updatedAt);
    return service;
  },
  listAppointments(salonId = demoSalon.id) {
    return withIds(loadSnapshot().appointments, salonId);
  },
  upsertAppointment(appointment: AppointmentRecord) {
    saveRow("appointments", appointment.salonId, appointment.id, appointment, appointment.updatedAt);
    return appointment;
  },
  listBookingRequests(salonId = demoSalon.id) {
    return withIds(loadSnapshot().bookingRequests, salonId);
  },
  upsertBookingRequest(request: BookingRequestRecord) {
    saveRow("booking_requests", request.salonId, request.id, request, request.updatedAt);
    return request;
  },
  getPolicy(salonId = demoSalon.id) {
    const snapshot = loadSnapshot();
    return snapshot.policies.salonId === salonId ? snapshot.policies : demoPolicies;
  },
  updatePolicy(policy: PolicyRecord) {
    saveRow("policies", policy.salonId, policy.id, policy, policy.updatedAt);
    return policy;
  },
  listMessageTemplates(salonId = demoSalon.id) {
    return loadSnapshot().messageTemplates.filter((item) => item.salonId === salonId);
  },
  upsertMessageTemplate(template: MessageTemplateRecord) {
    saveRow("message_templates", template.salonId, template.id, template, template.updatedAt);
    return template;
  },
  listConnections(salonId = demoSalon.id) {
    return loadSnapshot().connections.filter((item) => item.salonId === salonId);
  },
  upsertConnection(connection: IntegrationConnectionRecord) {
    saveRow("integrations", connection.salonId, connection.id, connection, connection.updatedAt);
    return connection;
  },
  listReminders(salonId = demoSalon.id) {
    return loadSnapshot().reminders.filter((item) => item.salonId === salonId);
  },
  upsertReminder(reminder: ReminderQueueRecord) {
    saveRow("reminders", reminder.salonId, reminder.id, reminder, reminder.updatedAt);
    return reminder;
  },
  summary(salonId = demoSalon.id) {
    const snapshot = loadSnapshot();
    return computeSummary(snapshot.salon, snapshot.clients, snapshot.appointments, snapshot.bookingRequests, snapshot.reminders);
  },
  setSeedData() {
    if (USE_MOCK_ONLY) return;
    mkdirSync(DATA_DIR, { recursive: true });
    const db = openDb();
    ensureTables(db);
    saveRow("salon_settings", demoSalon.id, demoSalon.id, demoSalon, demoSalon.updatedAt);
    demoClients.forEach((item) => saveRow("clients", item.salonId, item.id, item, item.updatedAt));
    demoServices.forEach((item) => saveRow("services", item.salonId, item.id, item, item.updatedAt));
    demoAppointments.forEach((item) => saveRow("appointments", item.salonId, item.id, item, item.updatedAt));
    demoBookingRequests.forEach((item) => saveRow("booking_requests", item.salonId, item.id, item, item.updatedAt));
    saveRow("policies", demoPolicies.salonId, demoPolicies.id, demoPolicies, demoPolicies.updatedAt);
    demoMessageTemplates.forEach((item) => saveRow("message_templates", item.salonId, item.id, item, item.updatedAt));
    demoConnections.forEach((item) => saveRow("integrations", item.salonId, item.id, item, item.updatedAt));
    demoReminders.forEach((item) => saveRow("reminders", item.salonId, item.id, item, item.createdAt));
    db.close();
  },
};
