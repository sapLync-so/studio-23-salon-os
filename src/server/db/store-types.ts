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

export type PaymentProvider = "stripe" | "square" | "paypal" | "manual_link";
export type PaymentType = "deposit" | "balance" | "cancellation_fee" | "refund";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface PaymentRecord {
  id: string;
  salonId: string;
  bookingId: string | null;
  appointmentId: string | null;
  clientId: string;
  amountCents: number;
  currency: string;
  paymentType: PaymentType;
  provider: PaymentProvider;
  status: PaymentStatus;
  checkoutUrl: string | null;
  externalId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentSettings {
  manualPaymentUrl: string;
  manualPaymentLabel: string;
  manualPaymentInstructions: string;
}

export interface StoreSnapshot {
  salon: SalonRecord;
  services: ServiceRecord[];
  clients: ClientRecord[];
  appointments: AppointmentRecord[];
  bookingRequests: BookingRequestRecord[];
  policies: PolicyRecord;
  messageTemplates: MessageTemplateRecord[];
  blockedTimes: BlockedTimeRow[];
  payments: PaymentRecord[];
  paymentSettings: PaymentSettings;
  summary: DashboardSummary;
}