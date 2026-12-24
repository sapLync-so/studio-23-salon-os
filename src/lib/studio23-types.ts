export type BookingMode = "request" | "direct";
export type SchedulingLogic = "business-hours-minus-busy" | "manual-availability";
export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no-show";
export type RequestStatus = "new" | "approved" | "declined" | "needs-info";
export type ReminderStatus = "queued" | "sent" | "failed" | "skipped";
export type IntegrationProvider = "google-calendar" | "gmail";
export type SalonRole = "owner" | "admin" | "assistant";

export interface BrandColors {
  background: string;
  surface: string;
  foreground: string;
  muted: string;
  accent: string;
  accentSoft: string;
  border: string;
}

export interface BusinessHoursEntry {
  day: string;
  start: string;
  end: string;
  closed?: boolean;
}

export interface ScheduleSettings {
  bookingMode: BookingMode;
  schedulingLogic: SchedulingLogic;
  businessHours: BusinessHoursEntry[];
  closedDays: string[];
  breakBlocks: { day: string; start: string; end: string }[];
  sameDayBookingAllowed: boolean;
  minimumNoticeHours: number;
  maximumBookingWindowDays: number;
  slotDurationMinutes: number;
  bufferMinutes: number;
  timezone: string;
  directBookingEnabled: boolean;
  manualAvailabilityCalendarId?: string | null;
}

export interface SalonPublicProfileSocialProof {
  rating?: number;
  reviewCount?: number;
  featuredQuote?: string;
}

export interface SalonPublicProfile {
  tagline?: string;
  headline?: string;
  about?: string;
  stylistName?: string;
  stylistTitle?: string;
  locationNote?: string;
  heroImageUrl?: string;
  marqueeTerms?: string[];
  socialProof?: SalonPublicProfileSocialProof;
}

export interface SalonRecord {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string;
  address: string;
  logoUrl: string;
  instagramUrl: string;
  websiteUrl: string;
  bookingPageSlug: string;
  brandColors: BrandColors;
  googleCalendarId: string | null;
  googleAccountConnected: boolean;
  gmailConnected: boolean;
  bookingMode: BookingMode;
  scheduleSettings: ScheduleSettings;
  publicProfile: SalonPublicProfile;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  salonId: string;
  name: string;
  email: string;
  role: SalonRole;
  createdAt: string;
}

export interface ClientRecord {
  id: string;
  salonId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  newOrReturning: string;
  notes: string;
  consentToMessages: boolean;
  preferredServices: string[];
  lastAppointmentAt: string | null;
  rebookingStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRecord {
  id: string;
  salonId: string;
  name: string;
  category: string;
  description: string;
  price: number;
  depositAmount: number;
  durationMinutes: number;
  bufferMinutes: number;
  prepInstructions: string;
  consultationRequired: boolean;
  onlineBookingEnabled: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StylistRecord {
  id: string;
  salonId: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentRecord {
  id: string;
  salonId: string;
  clientId: string;
  serviceId: string;
  stylistId: string | null;
  requestedDateTime: string;
  confirmedStartTime: string | null;
  confirmedEndTime: string | null;
  status: AppointmentStatus;
  googleCalendarEventId: string | null;
  notes: string;
  internalNotes: string;
  reminderStatus: ReminderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRequestRecord {
  id: string;
  salonId: string;
  clientId: string;
  serviceId: string;
  preferredDate: string;
  preferredTime: string;
  status: RequestStatus;
  notes: string;
  serviceNotes: string;
  allergies: string;
  consentToReminders: boolean;
  policyAcknowledged: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyRecord {
  id: string;
  salonId: string;
  cancellationPolicy: string;
  reschedulePolicy: string;
  noShowPolicy: string;
  lateArrivalPolicy: string;
  depositPolicy: string;
  guestPolicy: string;
  prepPolicy: string;
  updatedAt: string;
}

export interface MessageTemplateRecord {
  id: string;
  salonId: string;
  type: string;
  subject: string;
  body: string;
  active: boolean;
  updatedAt: string;
}

export interface IntegrationConnectionRecord {
  id: string;
  salonId: string;
  provider: IntegrationProvider;
  accessTokenEncryptedPlaceholder: string;
  refreshTokenEncryptedPlaceholder: string;
  status: string;
  connectedAt: string;
  updatedAt: string;
}

export interface GoogleCalendarConnectionRecord {
  id: string;
  salonId: string;
  calendarId: string | null;
  calendarName: string | null;
  status: string;
  syncMode: "mock" | "oauth";
  connectedAt: string | null;
  updatedAt: string;
}

export interface GoogleSheetsConnectionRecord {
  id: string;
  salonId: string;
  spreadsheetId: string | null;
  spreadsheetName: string | null;
  status: string;
  syncMode: "mock" | "oauth";
  connectedAt: string | null;
  updatedAt: string;
}

export interface MonthlyForecastRecord {
  id: string;
  salonId: string;
  month: string;
  totalAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShows: number;
  estimatedGrossRevenue: number;
  depositsCollected: number;
  estimatedBalanceDue: number;
  projectedMonthlyRevenue: number;
  averageServicePrice: number;
  revenueByService: { serviceId: string; serviceName: string; revenue: number }[];
  revenueByWeek: { label: string; revenue: number }[];
  createdAt: string;
  updatedAt: string;
}

export interface TrafficEventRecord {
  id: string;
  salonId: string;
  date: string;
  bookingPageVisits: number;
  bookingFormStarts: number;
  bookingFormSubmissions: number;
  appointmentRequests: number;
  approvedAppointments: number;
  declinedRequests: number;
  newClients: number;
  returningClients: number;
  topRequestedService: string;
  sourceReferral: string;
  conversionRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLogRecord {
  id: string;
  salonId: string;
  appointmentId: string;
  clientId: string;
  paymentStatus: string;
  depositAmount: number;
  balanceDue: number;
  collectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderQueueRecord {
  id: string;
  salonId: string;
  appointmentId: string;
  recipientType: string;
  recipientEmail: string;
  recipientPhone: string;
  reminderType: string;
  scheduledFor: string;
  status: ReminderStatus;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarSlot {
  start: string;
  end: string;
  available: boolean;
  reason?: string;
}

export interface SalonSettingsResponse {
  salon: SalonRecord;
  policy: PolicyRecord;
  messageTemplates: MessageTemplateRecord[];
  connections: IntegrationConnectionRecord[];
}

export interface BookingRequestInput {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  newOrReturning: string;
  serviceId: string;
  preferredDate: string;
  preferredTime: string;
  serviceNotes: string;
  allergies: string;
  consentToReminders: boolean;
  policyAcknowledged: boolean;
  /** Honeypot — must stay empty */
  website?: string;
}

export interface DashboardSummary {
  todayCount: number;
  upcomingCount: number;
  pendingRequestsCount: number;
  clientCount: number;
  reminderCount: number;
  revenueEstimate: number;
}

export interface PublicBookingData {
  salon: SalonRecord;
  services: ServiceRecord[];
  availability: CalendarSlot[];
  policy: PolicyRecord;
  gallery: { src: string; alt: string; title: string }[];
}
