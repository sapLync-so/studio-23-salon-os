import { z } from "zod";

export const appointmentStatusSchema = z.enum(["pending", "confirmed", "completed", "cancelled", "no-show"]);
export const requestStatusSchema = z.enum(["new", "approved", "declined", "needs-info"]);

const emailSchema = z.string().trim().email().max(254);
const phoneSchema = z.string().trim().min(7).max(32);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/);

export const publicBookingSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: emailSchema,
  phone: phoneSchema,
  newOrReturning: z.string().trim().max(40),
  serviceId: z.string().trim().min(1).max(64),
  preferredDate: dateSchema,
  preferredTime: timeSchema,
  serviceNotes: z.string().trim().max(4000).optional().default(""),
  allergies: z.string().trim().max(2000).optional().default(""),
  consentToReminders: z.boolean(),
  policyAcknowledged: z.literal(true),
  website: z.string().max(0).optional(),
});

export const bookingRequestStatusSchema = z.object({
  status: requestStatusSchema,
});

export const clientUpsertSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: emailSchema,
  phone: phoneSchema,
  newOrReturning: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(8000).optional(),
  consentToMessages: z.boolean().optional(),
  preferredServices: z.array(z.string()).optional(),
  lastAppointmentAt: z.string().nullable().optional(),
  rebookingStatus: z.string().trim().max(80).optional(),
});

export const serviceUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().max(80).optional(),
  description: z.string().trim().max(8000).optional(),
  price: z.coerce.number().min(0).max(1_000_000),
  depositAmount: z.coerce.number().min(0).max(1_000_000),
  durationMinutes: z.coerce.number().int().min(5).max(600),
  bufferMinutes: z.coerce.number().int().min(0).max(240),
  prepInstructions: z.string().trim().max(4000).optional(),
  consultationRequired: z.boolean().optional(),
  onlineBookingEnabled: z.boolean().optional(),
  active: z.boolean().optional(),
});

export const appointmentStatusUpdateSchema = z.object({
  status: appointmentStatusSchema,
});

export const messageTemplateSchema = z.object({
  id: z.string().optional(),
  type: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(12000),
  active: z.boolean().optional(),
});

const salonPublicProfileSchema = z.object({
  tagline: z.string().trim().max(400).optional(),
  headline: z.string().trim().max(300).optional(),
  about: z.string().trim().max(4000).optional(),
  stylistName: z.string().trim().max(120).optional(),
  stylistTitle: z.string().trim().max(120).optional(),
  locationNote: z.string().trim().max(300).optional(),
  heroImageUrl: z.string().trim().max(500).optional(),
  marqueeTerms: z.array(z.string().trim().max(80)).max(24).optional(),
  socialProof: z
    .object({
      rating: z.number().min(0).max(5).optional(),
      reviewCount: z.number().int().min(0).optional(),
      featuredQuote: z.string().trim().max(500).optional(),
    })
    .optional(),
});

export const salonSettingsSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  email: emailSchema.optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(500).optional(),
  instagramUrl: z.string().trim().max(500).optional(),
  websiteUrl: z.string().trim().max(500).optional(),
  bookingMode: z.enum(["request", "direct"]).optional(),
  scheduleSettings: z.record(z.string(), z.unknown()).optional(),
  brandColors: z.record(z.string(), z.string()).optional(),
  publicProfile: salonPublicProfileSchema.optional(),
});

export const paymentSettingsSchema = z.object({
  manualPaymentUrl: z.string().trim().max(2000).optional(),
  manualPaymentLabel: z.string().trim().max(120).optional(),
  manualPaymentInstructions: z.string().trim().max(4000).optional(),
});

export const markPaymentPaidSchema = z.object({
  paymentId: z.string().trim().min(1),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
});

export const blockedTimeSchema = z.object({
  blockDate: dateSchema.optional(),
  dayOfWeek: z.string().trim().max(20).optional(),
  startTime: timeSchema,
  endTime: timeSchema,
  reason: z.string().trim().max(500).optional(),
});

export function parseJson<T>(schema: z.ZodType<T>, data: unknown): { ok: true; data: T } | { ok: false; error: string } {
  const result = schema.safeParse(data);
  if (!result.success) {
    return { ok: false, error: result.error.issues.map((i) => i.message).join("; ") };
  }
  return { ok: true, data: result.data };
}