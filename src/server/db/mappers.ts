import type {
  AppointmentRecord,
  BookingRequestRecord,
  ClientRecord,
  MessageTemplateRecord,
  PolicyRecord,
  SalonRecord,
  ServiceRecord,
} from "@/lib/studio23-types";
import type { BlockedTimeRow } from "@/server/availability";

type SalonRow = {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  logo_url: string;
  instagram_url: string;
  website_url: string;
  booking_page_slug: string;
  brand_colors: SalonRecord["brandColors"];
  schedule_settings: SalonRecord["scheduleSettings"];
  public_profile?: SalonRecord["publicProfile"];
  booking_mode: SalonRecord["bookingMode"];
  google_calendar_id: string | null;
  google_account_connected: boolean;
  gmail_connected: boolean;
  created_at: string;
  updated_at: string;
};

export function mapSalon(row: SalonRow): SalonRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    email: row.email,
    phone: row.phone,
    address: row.address,
    logoUrl: row.logo_url,
    instagramUrl: row.instagram_url,
    websiteUrl: row.website_url,
    bookingPageSlug: row.booking_page_slug,
    brandColors: row.brand_colors,
    googleCalendarId: row.google_calendar_id,
    googleAccountConnected: row.google_account_connected,
    gmailConnected: row.gmail_connected,
    bookingMode: row.booking_mode,
    scheduleSettings: row.schedule_settings,
    publicProfile: row.public_profile ?? {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapClient(row: Record<string, unknown>): ClientRecord {
  return {
    id: String(row.id),
    salonId: String(row.salon_id),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    email: String(row.email),
    phone: String(row.phone),
    newOrReturning: String(row.new_or_returning),
    notes: String(row.notes ?? ""),
    consentToMessages: Boolean(row.consent_to_messages),
    preferredServices: Array.isArray(row.preferred_services)
      ? (row.preferred_services as string[])
      : [],
    lastAppointmentAt: row.last_appointment_at ? String(row.last_appointment_at) : null,
    rebookingStatus: String(row.rebooking_status ?? "New lead"),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapService(row: Record<string, unknown>): ServiceRecord {
  return {
    id: String(row.id),
    salonId: String(row.salon_id),
    name: String(row.name),
    category: String(row.category),
    description: String(row.description ?? ""),
    price: Number(row.price_cents ?? 0) / 100,
    depositAmount: Number(row.deposit_amount_cents ?? 0) / 100,
    durationMinutes: Number(row.duration_minutes),
    bufferMinutes: Number(row.buffer_minutes ?? 0),
    prepInstructions: String(row.prep_instructions ?? ""),
    consultationRequired: Boolean(row.consultation_required),
    onlineBookingEnabled: Boolean(row.online_booking_enabled),
    active: Boolean(row.active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapAppointment(row: Record<string, unknown>): AppointmentRecord {
  return {
    id: String(row.id),
    salonId: String(row.salon_id),
    clientId: String(row.client_id),
    serviceId: String(row.service_id),
    stylistId: row.stylist_id ? String(row.stylist_id) : null,
    requestedDateTime: String(row.requested_date_time),
    confirmedStartTime: row.confirmed_start_time ? String(row.confirmed_start_time) : null,
    confirmedEndTime: row.confirmed_end_time ? String(row.confirmed_end_time) : null,
    status: row.status as AppointmentRecord["status"],
    googleCalendarEventId: row.google_calendar_event_id ? String(row.google_calendar_event_id) : null,
    notes: String(row.notes ?? ""),
    internalNotes: String(row.internal_notes ?? ""),
    reminderStatus: row.reminder_status as AppointmentRecord["reminderStatus"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapBookingRequest(row: Record<string, unknown>): BookingRequestRecord {
  return {
    id: String(row.id),
    salonId: String(row.salon_id),
    clientId: String(row.client_id),
    serviceId: String(row.service_id),
    preferredDate: String(row.preferred_date).slice(0, 10),
    preferredTime: String(row.preferred_time),
    status: row.status as BookingRequestRecord["status"],
    notes: String(row.notes ?? ""),
    serviceNotes: String(row.service_notes ?? ""),
    allergies: String(row.allergies ?? ""),
    consentToReminders: Boolean(row.consent_to_reminders),
    policyAcknowledged: Boolean(row.policy_acknowledged),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapPolicy(row: Record<string, unknown>): PolicyRecord {
  return {
    id: String(row.id),
    salonId: String(row.salon_id),
    cancellationPolicy: String(row.cancellation_policy ?? ""),
    reschedulePolicy: String(row.reschedule_policy ?? ""),
    noShowPolicy: String(row.no_show_policy ?? ""),
    lateArrivalPolicy: String(row.late_arrival_policy ?? ""),
    depositPolicy: String(row.deposit_policy ?? ""),
    guestPolicy: String(row.guest_policy ?? ""),
    prepPolicy: String(row.prep_policy ?? ""),
    updatedAt: String(row.updated_at),
  };
}

export function mapMessageTemplate(row: Record<string, unknown>): MessageTemplateRecord {
  return {
    id: String(row.id),
    salonId: String(row.salon_id),
    type: String(row.type),
    subject: String(row.subject),
    body: String(row.body),
    active: Boolean(row.active),
    updatedAt: String(row.updated_at),
  };
}

export function mapBlocked(row: Record<string, unknown>): BlockedTimeRow {
  return {
    dayOfWeek: row.day_of_week ? String(row.day_of_week) : null,
    blockDate: row.block_date ? String(row.block_date).slice(0, 10) : null,
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    reason: String(row.reason ?? ""),
  };
}