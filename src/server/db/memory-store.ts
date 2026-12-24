import type {
  AppointmentRecord,
  BookingRequestRecord,
  ClientRecord,
  DashboardSummary,
  MessageTemplateRecord,
  PolicyRecord,
  SalonRecord,
  ServiceRecord,
} from "@/lib/studio23-types";
import type { BlockedTimeRow } from "@/server/availability";
import { computeAvailability, slotFitsAvailability } from "@/server/availability";
import { demoPolicies, demoSalon, demoServices } from "@/lib/studio23-data";
import { makeId, normalizeEmail, normalizePhone } from "@/server/db/normalize";
import type { PaymentRecord, PaymentSettings, StoreSnapshot } from "@/server/db/store-types";

/** In-memory store — only for automated tests (STUDIO23_TEST_MODE=1). */
export class MemoryStore {
  salon: SalonRecord = structuredClone(demoSalon);
  policies: PolicyRecord = structuredClone(demoPolicies);
  services: ServiceRecord[] = structuredClone(demoServices).map((s) => ({ ...s }));
  clients: ClientRecord[] = [];
  appointments: AppointmentRecord[] = [];
  bookingRequests: BookingRequestRecord[] = [];
  messageTemplates: MessageTemplateRecord[] = [];
  blockedTimes: BlockedTimeRow[] = [];
  payments: PaymentRecord[] = [];
  paymentSettings: PaymentSettings = {
    manualPaymentUrl: "",
    manualPaymentLabel: "Venmo / Zelle / Cash App",
    manualPaymentInstructions: "",
  };

  reset(): void {
    this.clients = [];
    this.appointments = [];
    this.bookingRequests = [];
    this.messageTemplates = [];
    this.blockedTimes = [];
    this.payments = [];
  }

  async getSalonBySlug(slug: string): Promise<SalonRecord | null> {
    return this.salon.slug === slug || this.salon.bookingPageSlug === slug ? this.salon : null;
  }

  async getSalonById(id: string): Promise<SalonRecord | null> {
    return this.salon.id === id ? this.salon : null;
  }

  computeSummary(): DashboardSummary {
    const today = new Date().toISOString().slice(0, 10);
    return {
      todayCount: this.appointments.filter(
        (a) =>
          a.requestedDateTime.startsWith(today) ||
          (a.confirmedStartTime?.startsWith(today) ?? false),
      ).length,
      upcomingCount: this.appointments.filter(
        (a) => a.status === "confirmed" || a.status === "pending",
      ).length,
      pendingRequestsCount: this.bookingRequests.filter((r) => r.status === "new").length,
      clientCount: this.clients.length,
      reminderCount: 0,
      revenueEstimate: this.appointments.reduce((sum, appt) => {
        const svc = this.services.find((s) => s.id === appt.serviceId);
        if (!svc || (appt.status !== "confirmed" && appt.status !== "completed")) return sum;
        return sum + svc.price;
      }, 0),
    };
  }

  async snapshot(salonId: string): Promise<StoreSnapshot> {
    return {
      salon: this.salon,
      services: this.services.filter((s) => s.salonId === salonId),
      clients: this.clients.filter((c) => c.salonId === salonId),
      appointments: this.appointments.filter((a) => a.salonId === salonId),
      bookingRequests: this.bookingRequests.filter((r) => r.salonId === salonId),
      policies: this.policies,
      messageTemplates: this.messageTemplates.filter((t) => t.salonId === salonId),
      blockedTimes: this.blockedTimes,
      payments: this.payments.filter((p) => p.salonId === salonId),
      paymentSettings: this.paymentSettings,
      summary: this.computeSummary(),
    };
  }

  getAvailability(salonId: string): ReturnType<typeof computeAvailability> {
    return computeAvailability({
      salon: this.salon,
      services: this.services.filter((s) => s.salonId === salonId && s.active),
      appointments: this.appointments.filter((a) => a.salonId === salonId),
      blockedTimes: this.blockedTimes,
    });
  }

  async findOrCreateClient(input: {
    salonId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    newOrReturning: string;
    notes: string;
    consentToMessages: boolean;
  }): Promise<ClientRecord> {
    const emailNorm = normalizeEmail(input.email);
    const phoneNorm = normalizePhone(input.phone);
    const existing =
      this.clients.find(
        (c) =>
          c.salonId === input.salonId &&
          (normalizeEmail(c.email) === emailNorm ||
            (phoneNorm && normalizePhone(c.phone) === phoneNorm)),
      ) ?? null;
    const now = new Date().toISOString();
    if (existing) {
      const updated: ClientRecord = {
        ...existing,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        email: input.email,
        notes: input.notes || existing.notes,
        consentToMessages: input.consentToMessages,
        newOrReturning: input.newOrReturning,
        updatedAt: now,
      };
      this.clients = this.clients.map((c) => (c.id === existing.id ? updated : c));
      return updated;
    }
    const client: ClientRecord = {
      id: makeId("client"),
      salonId: input.salonId,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      newOrReturning: input.newOrReturning,
      notes: input.notes,
      consentToMessages: input.consentToMessages,
      preferredServices: [],
      lastAppointmentAt: null,
      rebookingStatus: "New lead",
      createdAt: now,
      updatedAt: now,
    };
    this.clients.push(client);
    return client;
  }

  async archiveClient(salonId: string, clientId: string): Promise<boolean> {
    const before = this.clients.length;
    this.clients = this.clients.filter((c) => !(c.salonId === salonId && c.id === clientId));
    return this.clients.length < before;
  }

  async upsertBookingRequest(request: BookingRequestRecord): Promise<BookingRequestRecord> {
    const idx = this.bookingRequests.findIndex((r) => r.id === request.id);
    if (idx >= 0) this.bookingRequests[idx] = request;
    else this.bookingRequests.push(request);
    return request;
  }

  async upsertAppointment(appointment: AppointmentRecord): Promise<AppointmentRecord> {
    const idx = this.appointments.findIndex((a) => a.id === appointment.id);
    if (idx >= 0) this.appointments[idx] = appointment;
    else this.appointments.push(appointment);
    return appointment;
  }

  async upsertService(service: ServiceRecord): Promise<ServiceRecord> {
    const idx = this.services.findIndex((s) => s.id === service.id);
    if (idx >= 0) this.services[idx] = service;
    else this.services.push(service);
    return service;
  }

  async upsertMessageTemplate(template: MessageTemplateRecord): Promise<MessageTemplateRecord> {
    const idx = this.messageTemplates.findIndex((t) => t.id === template.id);
    if (idx >= 0) this.messageTemplates[idx] = template;
    else this.messageTemplates.push(template);
    return template;
  }

  async updateSalon(partial: Partial<SalonRecord>): Promise<SalonRecord> {
    this.salon = {
      ...this.salon,
      ...partial,
      scheduleSettings: {
        ...this.salon.scheduleSettings,
        ...(partial.scheduleSettings ?? {}),
      },
      brandColors: {
        ...this.salon.brandColors,
        ...(partial.brandColors ?? {}),
      },
      publicProfile: {
        ...this.salon.publicProfile,
        ...(partial.publicProfile ?? {}),
      },
      updatedAt: new Date().toISOString(),
    };
    return this.salon;
  }

  async updatePaymentSettings(settings: Partial<PaymentSettings>): Promise<PaymentSettings> {
    this.paymentSettings = { ...this.paymentSettings, ...settings };
    return this.paymentSettings;
  }

  async createPayment(payment: PaymentRecord): Promise<PaymentRecord> {
    this.payments.push(payment);
    return payment;
  }

  async updatePayment(
    salonId: string,
    paymentId: string,
    patch: Partial<PaymentRecord>,
  ): Promise<PaymentRecord | null> {
    const idx = this.payments.findIndex((p) => p.salonId === salonId && p.id === paymentId);
    if (idx < 0) return null;
    this.payments[idx] = { ...this.payments[idx], ...patch, updatedAt: new Date().toISOString() };
    return this.payments[idx];
  }

  validateSlot(
    salonId: string,
    serviceId: string,
    preferredDate: string,
    preferredTime: string,
  ): { ok: boolean; error?: string } {
    const service = this.services.find((s) => s.id === serviceId && s.salonId === salonId);
    if (!service) return { ok: false, error: "Service not found" };
    return slotFitsAvailability(
      this.salon,
      service,
      this.appointments.filter((a) => a.salonId === salonId),
      this.blockedTimes,
      preferredDate,
      preferredTime,
    );
  }

  async isStylistForSalon(_salonId: string, userId: string): Promise<boolean> {
    return userId === "test-auth-user";
  }
}