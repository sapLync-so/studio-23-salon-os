import type { PaymentProvider } from "@/server/db/store-types";

export interface CheckoutInput {
  salonId: string;
  appointmentId: string | null;
  bookingId: string | null;
  clientId: string;
  amountCents: number;
  currency: string;
  paymentType: "deposit" | "balance" | "cancellation_fee" | "refund";
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  provider: PaymentProvider;
  status: "pending" | "unpaid";
  checkoutUrl: string | null;
  externalId: string | null;
}

export interface PaymentAdapter {
  provider: PaymentProvider;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  verifyWebhook(_headers: Headers, _rawBody: string): Promise<{ ok: boolean; eventId?: string }>;
}

export interface ManualPaymentConfig {
  url: string;
  label: string;
  instructions: string;
}