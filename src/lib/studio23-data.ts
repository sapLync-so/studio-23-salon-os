import type {
  AdminUser,
  AppointmentRecord,
  BookingRequestRecord,
  CalendarSlot,
  ClientRecord,
  DashboardSummary,
  GoogleCalendarConnectionRecord,
  GoogleSheetsConnectionRecord,
  IntegrationConnectionRecord,
  MessageTemplateRecord,
  MonthlyForecastRecord,
  PaymentLogRecord,
  PolicyRecord,
  PublicBookingData,
  ReminderQueueRecord,
  SalonRecord,
  ServiceRecord,
  StylistRecord,
  TrafficEventRecord,
} from "./studio23-types";

const now = new Date();
const iso = (minutesOffset = 0) => new Date(now.getTime() + minutesOffset * 60_000).toISOString();

export const DEMO_SALON_ID = "salon_studio23";
export const DEMO_SALON_SLUG = "studio-23";

export const demoSalon: SalonRecord = {
  id: DEMO_SALON_ID,
  name: "Studio 23 Luxe",
  slug: DEMO_SALON_SLUG,
  email: "hello@studio23salon.com",
  phone: "Add Studio 23 phone number",
  address: "3 Old Trenton Road, Suite 4, Cranbury, NJ 08512",
  logoUrl: "/images/pegasus.png",
  instagramUrl: "#",
  websiteUrl: "#",
  bookingPageSlug: DEMO_SALON_SLUG,
  brandColors: {
    background: "#f4efe8",
    surface: "#fffaf3",
    foreground: "#2e241d",
    muted: "#665647",
    accent: "#7f6a45",
    accentSoft: "#d8c7a5",
    border: "rgba(46,36,29,0.12)",
  },
  googleCalendarId: null,
  googleAccountConnected: false,
  gmailConnected: false,
  bookingMode: "request",
  scheduleSettings: {
    bookingMode: "request",
    schedulingLogic: "business-hours-minus-busy",
    businessHours: [
      { day: "Monday", start: "09:00", end: "14:00", closed: true },
      { day: "Tuesday", start: "09:00", end: "14:00", closed: true },
      { day: "Wednesday", start: "09:00", end: "14:00" },
      { day: "Thursday", start: "09:00", end: "14:00" },
      { day: "Friday", start: "09:00", end: "14:00" },
      { day: "Saturday", start: "09:00", end: "14:00", closed: true },
      { day: "Sunday", start: "09:00", end: "14:00", closed: true },
    ],
    closedDays: ["Monday", "Tuesday", "Saturday", "Sunday"],
    breakBlocks: [],
    sameDayBookingAllowed: false,
    minimumNoticeHours: 24,
    maximumBookingWindowDays: 45,
    slotDurationMinutes: 30,
    bufferMinutes: 15,
    timezone: "America/New_York",
    directBookingEnabled: false,
    manualAvailabilityCalendarId: null,
  },
  publicProfile: {
    tagline:
      "A private suite experience in Cranbury. Share your service, preferred date, and hair goals — each visit is built around you.",
    headline: "Hair care, styled with care.",
    about:
      "At Studio 23 Luxe, nestled in Hamilton Market Place next to Kohl's within the My Salon Suite building, you'll find a calm, private studio focused on healthy hair and polished results. From silk presses and color to loc care and men's cuts, appointments are intentional, unrushed, and tailored to your lifestyle.",
    stylistName: "D'Andra",
    stylistTitle: "Master stylist",
    locationNote: "Suite 4 · My Salon Suite · Hamilton Market Place",
    marqueeTerms: ["Blowout", "Color", "Locs", "Men's cut", "Silk press", "Trim", "Consultation"],
  },
  createdAt: iso(-60 * 24 * 20),
  updatedAt: iso(),
};

export const demoAdminUsers: AdminUser[] = [
  {
    id: "user_studio23_owner",
    salonId: DEMO_SALON_ID,
    name: "[Client Name]",
    email: "[business Gmail]",
    role: "owner",
    createdAt: iso(-60 * 24 * 20),
  },
];

export const demoClients: ClientRecord[] = [
  {
    id: "client_1",
    salonId: DEMO_SALON_ID,
    firstName: "Maya",
    lastName: "Johnson",
    email: "maya@example.com",
    phone: "(609) 555-0190",
    newOrReturning: "Returning",
    notes: "Prefers silk press and early morning appointments.",
    consentToMessages: true,
    preferredServices: ["Silk Press", "Trim"],
    lastAppointmentAt: iso(-60 * 24 * 9),
    rebookingStatus: "Due soon",
    createdAt: iso(-60 * 24 * 60),
    updatedAt: iso(-60 * 24 * 1),
  },
  {
    id: "client_2",
    salonId: DEMO_SALON_ID,
    firstName: "Tiana",
    lastName: "Lewis",
    email: "tiana@example.com",
    phone: "(609) 555-0119",
    newOrReturning: "New",
    notes: "Interested in consultation for color refresh.",
    consentToMessages: true,
    preferredServices: ["Consultation"],
    lastAppointmentAt: null,
    rebookingStatus: "New lead",
    createdAt: iso(-60 * 24 * 3),
    updatedAt: iso(-60 * 24 * 1),
  },
];

export const demoServices: ServiceRecord[] = [
  {
    id: "service_1",
    salonId: DEMO_SALON_ID,
    name: "Silk Press",
    category: "Styling",
    description: "Smooth, polished finish with movement, body, and shine.",
    price: 125,
    depositAmount: 25,
    durationMinutes: 90,
    bufferMinutes: 15,
    prepInstructions: "Arrive with detangled hair and no heavy oils.",
    consultationRequired: false,
    onlineBookingEnabled: true,
    active: true,
    createdAt: iso(-60 * 24 * 40),
    updatedAt: iso(-60 * 24 * 1),
  },
  {
    id: "service_2",
    salonId: DEMO_SALON_ID,
    name: "Protective Style Install",
    category: "Styling",
    description: "Braids, twists, or loc maintenance styled with care and intention.",
    price: 225,
    depositAmount: 50,
    durationMinutes: 180,
    bufferMinutes: 20,
    prepInstructions: "Come with washed, fully dried hair unless otherwise noted.",
    consultationRequired: true,
    onlineBookingEnabled: true,
    active: true,
    createdAt: iso(-60 * 24 * 40),
    updatedAt: iso(-60 * 24 * 1),
  },
  {
    id: "service_3",
    salonId: DEMO_SALON_ID,
    name: "Consultation",
    category: "Planning",
    description: "A personalized assessment to discuss your hair goals, service needs, and next steps.",
    price: 35,
    depositAmount: 0,
    durationMinutes: 30,
    bufferMinutes: 10,
    prepInstructions: "Bring inspiration photos and questions.",
    consultationRequired: false,
    onlineBookingEnabled: true,
    active: true,
    createdAt: iso(-60 * 24 * 40),
    updatedAt: iso(-60 * 24 * 1),
  },
];

export const demoStylists: StylistRecord[] = [
  {
    id: "stylist_1",
    salonId: DEMO_SALON_ID,
    name: "Owner Stylist",
    email: "[business Gmail]",
    phone: "[business phone]",
    active: true,
    createdAt: iso(-60 * 24 * 20),
    updatedAt: iso(),
  },
];

export const demoAppointments: AppointmentRecord[] = [
  {
    id: "appt_1",
    salonId: DEMO_SALON_ID,
    clientId: "client_1",
    serviceId: "service_1",
    stylistId: "stylist_1",
    requestedDateTime: iso(60 * 18),
    confirmedStartTime: iso(60 * 18),
    confirmedEndTime: iso(60 * 19.5),
    status: "confirmed",
    googleCalendarEventId: null,
    notes: "Client requested soft layers and a trim.",
    internalNotes: "Offer rebooking at checkout.",
    reminderStatus: "queued",
    createdAt: iso(-60 * 24 * 2),
    updatedAt: iso(-60 * 24 * 1),
  },
  {
    id: "appt_2",
    salonId: DEMO_SALON_ID,
    clientId: "client_2",
    serviceId: "service_3",
    stylistId: null,
    requestedDateTime: iso(60 * 42),
    confirmedStartTime: null,
    confirmedEndTime: null,
    status: "pending",
    googleCalendarEventId: null,
    notes: "Prefers weekend consultation times.",
    internalNotes: "Needs calendar review after Google connect.",
    reminderStatus: "skipped",
    createdAt: iso(-60 * 8),
    updatedAt: iso(-60 * 8),
  },
];

export const demoBookingRequests: BookingRequestRecord[] = [
  {
    id: "req_1",
    salonId: DEMO_SALON_ID,
    clientId: "client_2",
    serviceId: "service_2",
    preferredDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 4).toISOString().slice(0, 10),
    preferredTime: "10:30",
    status: "new",
    notes: "Wants something low-maintenance and polished.",
    serviceNotes: "Open to suggestions on style and parting.",
    allergies: "None reported",
    consentToReminders: true,
    policyAcknowledged: true,
    createdAt: iso(-60 * 2),
    updatedAt: iso(-60 * 2),
  },
];

export const demoPolicies: PolicyRecord = {
  id: "policy_1",
  salonId: DEMO_SALON_ID,
  cancellationPolicy:
    "Cancellations must be made at least 24 hours in advance.",
  reschedulePolicy:
    "Reschedules are based on availability and should be requested before your appointment time.",
  noShowPolicy:
    "No-shows may require a deposit before booking future appointments.",
  lateArrivalPolicy:
    "Late arrivals may result in reduced service time or rescheduling.",
  depositPolicy:
    "Deposits are applied to your final balance unless otherwise stated.",
  guestPolicy:
    "Please arrive alone unless a guest is required for medical or childcare needs.",
  prepPolicy:
    "Please follow any prep instructions sent before your appointment.",
  updatedAt: iso(-60 * 24 * 2),
};

export const demoTemplateLibrary = [
  {
    id: "tpl_booking_received",
    title: "New appointment request to D’Andra",
    type: "booking-received",
    subject: "New Studio 23 request",
    body: "A new request was submitted for {{serviceName}} on {{preferredDate}} at {{preferredTime}}.",
  },
  {
    id: "tpl_confirmation",
    title: "Appointment confirmation to client",
    type: "confirmation",
    subject: "Your Studio 23 appointment is confirmed",
    body: "Hi {{firstName}}, your appointment for {{serviceName}} has been confirmed.",
  },
  {
    id: "tpl_reminder",
    title: "Appointment reminder to client",
    type: "reminder-client",
    subject: "Reminder for your Studio 23 visit",
    body: "Hi {{firstName}}, this is a reminder for your appointment tomorrow.",
  },
  {
    id: "tpl_owner_reminder",
    title: "Appointment reminder to D’Andra",
    type: "reminder-owner",
    subject: "Upcoming Studio 23 appointment",
    body: "You have an upcoming appointment with {{firstName}} {{lastName}}.",
  },
  {
    id: "tpl_reschedule",
    title: "Reschedule message",
    type: "reschedule",
    subject: "Updated appointment time",
    body: "Your Studio 23 appointment has been moved to {{date}} at {{time}}.",
  },
  {
    id: "tpl_cancellation",
    title: "Cancellation message",
    type: "cancellation",
    subject: "Studio 23 appointment cancelled",
    body: "Your appointment has been cancelled. Reply if you would like to rebook.",
  },
  {
    id: "tpl_noshow",
    title: "No-show follow-up",
    type: "no-show",
    subject: "Following up on your missed appointment",
    body: "We missed you at Studio 23. Reply to reschedule when you’re ready.",
  },
  {
    id: "tpl_aftercare",
    title: "Aftercare message",
    type: "aftercare",
    subject: "Your aftercare notes from Studio 23",
    body: "Here are your aftercare notes and product reminders.",
  },
  {
    id: "tpl_review",
    title: "Review request",
    type: "review-request",
    subject: "How was your Studio 23 experience?",
    body: "We would love your feedback after your appointment.",
  },
  {
    id: "tpl_rebooking",
    title: "Rebooking reminder",
    type: "rebooking",
    subject: "It may be time to rebook",
    body: "Hi {{firstName}}, you may be due to rebook your next service.",
  },
];

export const demoMessageTemplates: MessageTemplateRecord[] = demoTemplateLibrary.map((item) => ({
  id: item.id,
  salonId: DEMO_SALON_ID,
  type: item.type,
  subject: item.subject,
  body: item.body,
  active: true,
  updatedAt: iso(-60 * 24 * 1),
}));

export const demoConnections: IntegrationConnectionRecord[] = [
  {
    id: "conn_gcal",
    salonId: DEMO_SALON_ID,
    provider: "google-calendar",
    accessTokenEncryptedPlaceholder: "encrypted_access_token_placeholder",
    refreshTokenEncryptedPlaceholder: "encrypted_refresh_token_placeholder",
    status: "mock-connected",
    connectedAt: iso(-60 * 24 * 1),
    updatedAt: iso(-60 * 24 * 1),
  },
  {
    id: "conn_gmail",
    salonId: DEMO_SALON_ID,
    provider: "gmail",
    accessTokenEncryptedPlaceholder: "encrypted_access_token_placeholder",
    refreshTokenEncryptedPlaceholder: "encrypted_refresh_token_placeholder",
    status: "mock-connected",
    connectedAt: iso(-60 * 24 * 1),
    updatedAt: iso(-60 * 24 * 1),
  },
];

export const demoGoogleCalendarConnection: GoogleCalendarConnectionRecord = {
  id: "gcal_conn_1",
  salonId: DEMO_SALON_ID,
  calendarId: "primary",
  calendarName: "Studio 23 Calendar",
  status: "mock-connected",
  syncMode: "mock",
  connectedAt: iso(-60 * 24 * 1),
  updatedAt: iso(-60 * 24 * 1),
};

export const demoGoogleSheetsConnection: GoogleSheetsConnectionRecord = {
  id: "gsheets_conn_1",
  salonId: DEMO_SALON_ID,
  spreadsheetId: null,
  spreadsheetName: null,
  status: "mock-ready",
  syncMode: "mock",
  connectedAt: null,
  updatedAt: iso(-60 * 24 * 1),
};

export const demoMonthlyForecast: MonthlyForecastRecord = {
  id: "forecast_2026_05",
  salonId: DEMO_SALON_ID,
  month: new Date().toISOString().slice(0, 7),
  totalAppointments: 22,
  confirmedAppointments: 14,
  completedAppointments: 9,
  cancelledAppointments: 2,
  noShows: 1,
  estimatedGrossRevenue: 3620,
  depositsCollected: 650,
  estimatedBalanceDue: 970,
  projectedMonthlyRevenue: 4200,
  averageServicePrice: 165,
  revenueByService: [
    { serviceId: "service_1", serviceName: "Silk Press", revenue: 1250 },
    { serviceId: "service_2", serviceName: "Protective Style Install", revenue: 1650 },
    { serviceId: "service_3", serviceName: "Consultation", revenue: 120 },
  ],
  revenueByWeek: [
    { label: "Week 1", revenue: 860 },
    { label: "Week 2", revenue: 1015 },
    { label: "Week 3", revenue: 935 },
    { label: "Week 4", revenue: 810 },
  ],
  createdAt: iso(-60 * 24 * 1),
  updatedAt: iso(-60 * 24 * 1),
};

export const demoTrafficEvent: TrafficEventRecord = {
  id: "traffic_2026_05_28",
  salonId: DEMO_SALON_ID,
  date: new Date().toISOString().slice(0, 10),
  bookingPageVisits: 84,
  bookingFormStarts: 21,
  bookingFormSubmissions: 9,
  appointmentRequests: 9,
  approvedAppointments: 5,
  declinedRequests: 1,
  newClients: 4,
  returningClients: 5,
  topRequestedService: "Silk Press",
  sourceReferral: "Instagram",
  conversionRate: 0.107,
  createdAt: iso(-60 * 2),
  updatedAt: iso(-60 * 2),
};

export const demoPaymentLogs: PaymentLogRecord[] = [
  {
    id: "pay_1",
    salonId: DEMO_SALON_ID,
    appointmentId: "appt_1",
    clientId: "client_1",
    paymentStatus: "deposit-collected",
    depositAmount: 25,
    balanceDue: 100,
    collectedAt: iso(-60 * 24 * 2),
    createdAt: iso(-60 * 24 * 2),
    updatedAt: iso(-60 * 24 * 2),
  },
];

export const demoReminders: ReminderQueueRecord[] = [
  {
    id: "rem_1",
    salonId: DEMO_SALON_ID,
    appointmentId: "appt_1",
    recipientType: "client",
    recipientEmail: "maya@example.com",
    recipientPhone: "(609) 555-0190",
    reminderType: "24-hour",
    scheduledFor: iso(60 * 12),
    status: "queued",
    sentAt: null,
    createdAt: iso(-60 * 2),
    updatedAt: iso(-60 * 2),
  },
];

export const demoAvailability: CalendarSlot[] = [
  { start: iso(60 * 6), end: iso(60 * 7), available: true },
  { start: iso(60 * 7), end: iso(60 * 8), available: true },
  { start: iso(60 * 8), end: iso(60 * 9), available: false, reason: "Busy block" },
  { start: iso(60 * 9), end: iso(60 * 10), available: true },
  { start: iso(60 * 10), end: iso(60 * 11), available: true },
  { start: iso(60 * 11), end: iso(60 * 12), available: false, reason: "Lunch break" },
  { start: iso(60 * 12), end: iso(60 * 13), available: true },
  { start: iso(60 * 13), end: iso(60 * 14), available: true },
];

export const demoDashboardSummary: DashboardSummary = {
  todayCount: 4,
  upcomingCount: 12,
  pendingRequestsCount: 3,
  clientCount: 38,
  reminderCount: 7,
  revenueEstimate: 1825,
};

export const publicBookingData: PublicBookingData = {
  salon: demoSalon,
  services: demoServices,
  availability: demoAvailability,
  policy: demoPolicies,
  gallery: [
    { src: "/images/studio-23-hero-1.jpg", alt: "Studio 23 salon inspiration", title: "Signature styling" },
    { src: "/images/studio-23-gallery-1.jpg", alt: "Elegant salon detail", title: "Soft neutral atmosphere" },
    { src: "/images/studio-23-gallery-2.jpg", alt: "Luxury beauty styling", title: "Precision and polish" },
  ],
};

export const dashboardSnapshot = {
  salon: demoSalon,
  users: demoAdminUsers,
  clients: demoClients,
  services: demoServices,
  stylists: demoStylists,
  appointments: demoAppointments,
  bookingRequests: demoBookingRequests,
  policies: demoPolicies,
  templates: demoMessageTemplates,
  connections: demoConnections,
  reminders: demoReminders,
  summary: demoDashboardSummary,
  forecast: demoMonthlyForecast,
  traffic: demoTrafficEvent,
  paymentLogs: demoPaymentLogs,
  googleCalendarConnection: demoGoogleCalendarConnection,
  googleSheetsConnection: demoGoogleSheetsConnection,
  templateLibrary: demoTemplateLibrary,
};
