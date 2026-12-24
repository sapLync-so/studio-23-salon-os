import type {
  AppointmentRecord,
  BookingRequestRecord,
  ClientRecord,
  MessageTemplateRecord,
  SalonRecord,
  ServiceRecord,
} from "@/lib/studio23-types";
import { computeAvailability, slotFitsAvailability } from "@/server/availability";
import { getSupabaseAdmin } from "@/server/db/supabase-client";
import {
  mapAppointment,
  mapBlocked,
  mapBookingRequest,
  mapClient,
  mapMessageTemplate,
  mapPolicy,
  mapSalon,
  mapService,
} from "@/server/db/mappers";
import { makeId, normalizeEmail, normalizePhone } from "@/server/db/normalize";
import type { PaymentRecord, PaymentSettings, StoreSnapshot } from "@/server/db/store-types";
import { demoPolicies } from "@/lib/studio23-data";
import { getDefaultSalonSlug } from "@/server/env";

export class SupabaseStore {
  private async salonIdForSlug(slug: string): Promise<string | null> {
    const { data } = await getSupabaseAdmin()
      .from("salons")
      .select("id")
      .or(`slug.eq.${slug},booking_page_slug.eq.${slug}`)
      .maybeSingle();
    return data?.id ?? null;
  }

  async resolveDefaultSalonId(): Promise<string> {
    const slug = getDefaultSalonSlug();
    const id = await this.salonIdForSlug(slug);
    if (!id) throw new Error(`Salon not found for slug ${slug}`);
    return id;
  }

  async getSalonBySlug(slug: string): Promise<SalonRecord | null> {
    const { data } = await getSupabaseAdmin()
      .from("salons")
      .select("*")
      .or(`slug.eq.${slug},booking_page_slug.eq.${slug}`)
      .maybeSingle();
    return data ? mapSalon(data) : null;
  }

  async getSalonById(id: string): Promise<SalonRecord | null> {
    const { data } = await getSupabaseAdmin().from("salons").select("*").eq("id", id).maybeSingle();
    return data ? mapSalon(data) : null;
  }

  private async loadPolicies(salonId: string) {
    const { data } = await getSupabaseAdmin().from("policies").select("*").eq("salon_id", salonId).maybeSingle();
    return data ? mapPolicy(data) : { ...demoPolicies, salonId };
  }

  private async loadPaymentSettings(salonId: string): Promise<PaymentSettings> {
    const { data } = await getSupabaseAdmin()
      .from("salon_payment_settings")
      .select("*")
      .eq("salon_id", salonId)
      .maybeSingle();
    return {
      manualPaymentUrl: data?.manual_payment_url ?? "",
      manualPaymentLabel: data?.manual_payment_label ?? "Venmo / Zelle / Cash App",
      manualPaymentInstructions: data?.manual_payment_instructions ?? "",
    };
  }

  private mapPayment(row: Record<string, unknown>): PaymentRecord {
    return {
      id: String(row.id),
      salonId: String(row.salon_id),
      bookingId: row.booking_id ? String(row.booking_id) : null,
      appointmentId: row.appointment_id ? String(row.appointment_id) : null,
      clientId: String(row.client_id),
      amountCents: Number(row.amount_cents),
      currency: String(row.currency ?? "USD"),
      paymentType: row.payment_type as PaymentRecord["paymentType"],
      provider: row.provider as PaymentRecord["provider"],
      status: row.status as PaymentRecord["status"],
      checkoutUrl: row.checkout_url ? String(row.checkout_url) : null,
      externalId: row.external_id ? String(row.external_id) : null,
      paidAt: row.paid_at ? String(row.paid_at) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  computeSummary(
    clients: ClientRecord[],
    appointments: AppointmentRecord[],
    bookingRequests: BookingRequestRecord[],
    services: ServiceRecord[],
  ) {
    const today = new Date().toISOString().slice(0, 10);
    return {
      todayCount: appointments.filter(
        (a) =>
          a.requestedDateTime.startsWith(today) ||
          (a.confirmedStartTime?.startsWith(today) ?? false),
      ).length,
      upcomingCount: appointments.filter((a) => a.status === "confirmed" || a.status === "pending")
        .length,
      pendingRequestsCount: bookingRequests.filter((r) => r.status === "new").length,
      clientCount: clients.length,
      reminderCount: 0,
      revenueEstimate: appointments.reduce((sum, appt) => {
        const svc = services.find((s) => s.id === appt.serviceId);
        if (!svc || (appt.status !== "confirmed" && appt.status !== "completed")) return sum;
        return sum + svc.price;
      }, 0),
    };
  }

  async snapshot(salonId: string): Promise<StoreSnapshot> {
    const db = getSupabaseAdmin();
    const salon = await this.getSalonById(salonId);
    if (!salon) throw new Error("Salon not found");

    const [servicesRes, clientsRes, apptsRes, reqRes, tplRes, blockRes, payRes] = await Promise.all([
      db.from("services").select("*").eq("salon_id", salonId).order("updated_at", { ascending: false }),
      db.from("clients").select("*").eq("salon_id", salonId).is("archived_at", null).order("updated_at", { ascending: false }),
      db.from("appointments").select("*").eq("salon_id", salonId).order("updated_at", { ascending: false }),
      db.from("booking_requests").select("*").eq("salon_id", salonId).order("updated_at", { ascending: false }),
      db.from("message_templates").select("*").eq("salon_id", salonId).order("updated_at", { ascending: false }),
      db.from("blocked_times").select("*").eq("salon_id", salonId),
      db.from("payments").select("*").eq("salon_id", salonId).order("created_at", { ascending: false }),
    ]);

    const services = (servicesRes.data ?? []).map(mapService);
    const clients = (clientsRes.data ?? []).map(mapClient);
    const appointments = (apptsRes.data ?? []).map(mapAppointment);
    const bookingRequests = (reqRes.data ?? []).map(mapBookingRequest);
    const messageTemplates = (tplRes.data ?? []).map(mapMessageTemplate);
    const blockedTimes = (blockRes.data ?? []).map(mapBlocked);
    const payments = (payRes.data ?? []).map((row) => this.mapPayment(row));
    const policies = await this.loadPolicies(salonId);
    const paymentSettings = await this.loadPaymentSettings(salonId);

    return {
      salon,
      services,
      clients,
      appointments,
      bookingRequests,
      policies,
      messageTemplates,
      blockedTimes,
      payments,
      paymentSettings,
      summary: this.computeSummary(clients, appointments, bookingRequests, services),
    };
  }

  getAvailabilityFromSnapshot(snapshot: StoreSnapshot) {
    return computeAvailability({
      salon: snapshot.salon,
      services: snapshot.services.filter((s) => s.active && s.onlineBookingEnabled),
      appointments: snapshot.appointments,
      blockedTimes: snapshot.blockedTimes,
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
    const db = getSupabaseAdmin();
    const emailNorm = normalizeEmail(input.email);
    const phoneNorm = normalizePhone(input.phone);
    const { data: existing } = await db
      .from("clients")
      .select("*")
      .eq("salon_id", input.salonId)
      .is("archived_at", null)
      .or(`email_normalized.eq.${emailNorm},phone_normalized.eq.${phoneNorm}`)
      .limit(1)
      .maybeSingle();

    const now = new Date().toISOString();
    if (existing) {
      const { data, error } = await db
        .from("clients")
        .update({
          first_name: input.firstName,
          last_name: input.lastName,
          email: input.email,
          email_normalized: emailNorm,
          phone: input.phone,
          phone_normalized: phoneNorm,
          notes: input.notes || existing.notes,
          consent_to_messages: input.consentToMessages,
          new_or_returning: input.newOrReturning,
          updated_at: now,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw error;
      return mapClient(data);
    }

    const id = makeId("client");
    const { data, error } = await db
      .from("clients")
      .insert({
        id,
        salon_id: input.salonId,
        first_name: input.firstName,
        last_name: input.lastName,
        email: input.email,
        email_normalized: emailNorm,
        phone: input.phone,
        phone_normalized: phoneNorm,
        new_or_returning: input.newOrReturning,
        notes: input.notes,
        consent_to_messages: input.consentToMessages,
        preferred_services: [],
        rebooking_status: "New lead",
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapClient(data);
  }

  async archiveClient(salonId: string, clientId: string): Promise<boolean> {
    const { data, error } = await getSupabaseAdmin()
      .from("clients")
      .update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("salon_id", salonId)
      .eq("id", clientId)
      .is("archived_at", null)
      .select("id");
    if (error) throw error;
    return (data?.length ?? 0) > 0;
  }

  async upsertBookingRequest(request: BookingRequestRecord): Promise<BookingRequestRecord> {
    const { data, error } = await getSupabaseAdmin()
      .from("booking_requests")
      .upsert({
        id: request.id,
        salon_id: request.salonId,
        client_id: request.clientId,
        service_id: request.serviceId,
        preferred_date: request.preferredDate,
        preferred_time: request.preferredTime,
        status: request.status,
        notes: request.notes,
        service_notes: request.serviceNotes,
        allergies: request.allergies,
        consent_to_reminders: request.consentToReminders,
        policy_acknowledged: request.policyAcknowledged,
        created_at: request.createdAt,
        updated_at: request.updatedAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapBookingRequest(data);
  }

  async upsertAppointment(appointment: AppointmentRecord): Promise<AppointmentRecord> {
    const { data, error } = await getSupabaseAdmin()
      .from("appointments")
      .upsert({
        id: appointment.id,
        salon_id: appointment.salonId,
        client_id: appointment.clientId,
        service_id: appointment.serviceId,
        stylist_id: appointment.stylistId,
        requested_date_time: appointment.requestedDateTime,
        confirmed_start_time: appointment.confirmedStartTime,
        confirmed_end_time: appointment.confirmedEndTime,
        status: appointment.status,
        google_calendar_event_id: appointment.googleCalendarEventId,
        notes: appointment.notes,
        internal_notes: appointment.internalNotes,
        reminder_status: appointment.reminderStatus,
        created_at: appointment.createdAt,
        updated_at: appointment.updatedAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapAppointment(data);
  }

  async upsertService(service: ServiceRecord): Promise<ServiceRecord> {
    const { data, error } = await getSupabaseAdmin()
      .from("services")
      .upsert({
        id: service.id,
        salon_id: service.salonId,
        name: service.name,
        category: service.category,
        description: service.description,
        price_cents: Math.round(service.price * 100),
        deposit_amount_cents: Math.round(service.depositAmount * 100),
        duration_minutes: service.durationMinutes,
        buffer_minutes: service.bufferMinutes,
        prep_instructions: service.prepInstructions,
        consultation_required: service.consultationRequired,
        online_booking_enabled: service.onlineBookingEnabled,
        active: service.active,
        created_at: service.createdAt,
        updated_at: service.updatedAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapService(data);
  }

  async upsertMessageTemplate(template: MessageTemplateRecord): Promise<MessageTemplateRecord> {
    const { data, error } = await getSupabaseAdmin()
      .from("message_templates")
      .upsert({
        id: template.id,
        salon_id: template.salonId,
        type: template.type,
        subject: template.subject,
        body: template.body,
        active: template.active,
        updated_at: template.updatedAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapMessageTemplate(data);
  }

  async updateSalon(salonId: string, partial: Partial<SalonRecord>): Promise<SalonRecord> {
    const current = await this.getSalonById(salonId);
    if (!current) throw new Error("Salon not found");
    const updated: SalonRecord = {
      ...current,
      ...partial,
      scheduleSettings: { ...current.scheduleSettings, ...(partial.scheduleSettings ?? {}) },
      brandColors: { ...current.brandColors, ...(partial.brandColors ?? {}) },
      publicProfile: { ...current.publicProfile, ...(partial.publicProfile ?? {}) },
      updatedAt: new Date().toISOString(),
    };
    const { data, error } = await getSupabaseAdmin()
      .from("salons")
      .update({
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        address: updated.address,
        instagram_url: updated.instagramUrl,
        website_url: updated.websiteUrl,
        booking_mode: updated.bookingMode,
        brand_colors: updated.brandColors,
        schedule_settings: updated.scheduleSettings,
        public_profile: updated.publicProfile,
        updated_at: updated.updatedAt,
      })
      .eq("id", salonId)
      .select("*")
      .single();
    if (error) throw error;
    return mapSalon(data);
  }

  async updatePaymentSettings(salonId: string, settings: Partial<PaymentSettings>): Promise<PaymentSettings> {
    const current = await this.loadPaymentSettings(salonId);
    const merged = { ...current, ...settings };
    const { error } = await getSupabaseAdmin()
      .from("salon_payment_settings")
      .upsert({
        salon_id: salonId,
        manual_payment_url: merged.manualPaymentUrl,
        manual_payment_label: merged.manualPaymentLabel,
        manual_payment_instructions: merged.manualPaymentInstructions,
        updated_at: new Date().toISOString(),
      });
    if (error) throw error;
    return merged;
  }

  async createPayment(payment: PaymentRecord): Promise<PaymentRecord> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .insert({
        id: payment.id,
        salon_id: payment.salonId,
        booking_id: payment.bookingId,
        appointment_id: payment.appointmentId,
        client_id: payment.clientId,
        amount_cents: payment.amountCents,
        currency: payment.currency,
        payment_type: payment.paymentType,
        provider: payment.provider,
        status: payment.status,
        checkout_url: payment.checkoutUrl,
        external_id: payment.externalId,
        paid_at: payment.paidAt,
        created_at: payment.createdAt,
        updated_at: payment.updatedAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return this.mapPayment(data);
  }

  async updatePayment(
    salonId: string,
    paymentId: string,
    patch: Partial<PaymentRecord>,
  ): Promise<PaymentRecord | null> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .update({
        status: patch.status,
        checkout_url: patch.checkoutUrl,
        external_id: patch.externalId,
        paid_at: patch.paidAt,
        updated_at: new Date().toISOString(),
      })
      .eq("salon_id", salonId)
      .eq("id", paymentId)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? this.mapPayment(data) : null;
  }

  async validateSlot(
    salonId: string,
    serviceId: string,
    preferredDate: string,
    preferredTime: string,
  ): Promise<{ ok: boolean; error?: string }> {
    const snapshot = await this.snapshot(salonId);
    const service = snapshot.services.find((s) => s.id === serviceId);
    if (!service) return { ok: false, error: "Service not found" };
    return slotFitsAvailability(
      snapshot.salon,
      service,
      snapshot.appointments,
      snapshot.blockedTimes,
      preferredDate,
      preferredTime,
    );
  }

  async isStylistForSalon(salonId: string, userId: string): Promise<boolean> {
    const { data } = await getSupabaseAdmin()
      .from("salon_stylists")
      .select("id")
      .eq("salon_id", salonId)
      .eq("auth_user_id", userId)
      .eq("active", true)
      .maybeSingle();
    return Boolean(data);
  }

  async linkStylistAuthUser(salonId: string, email: string, authUserId: string): Promise<void> {
    const normalized = normalizeEmail(email);
    const db = getSupabaseAdmin();
    const { data: existing } = await db
      .from("salon_stylists")
      .select("id")
      .eq("salon_id", salonId)
      .eq("email", normalized)
      .maybeSingle();
    if (existing) {
      const { error } = await db
        .from("salon_stylists")
        .update({ auth_user_id: authUserId, active: true, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      if (error) throw error;
      return;
    }
    const { error } = await db.from("salon_stylists").insert({
      salon_id: salonId,
      email: normalized,
      name: email.split("@")[0] ?? "Stylist",
      auth_user_id: authUserId,
      role: "owner",
      active: true,
    });
    if (error) throw error;
  }
}