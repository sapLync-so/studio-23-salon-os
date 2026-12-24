import type { PaymentAdapter, CheckoutInput, CheckoutResult } from "@/server/payments/types";

function notConfigured(provider: "stripe" | "square" | "paypal"): PaymentAdapter {
  return {
    provider,
    async createCheckout(_input: CheckoutInput): Promise<CheckoutResult> {
      throw new Error(`${provider} is not configured. Add API credentials in environment variables.`);
    },
    async verifyWebhook(headers: Headers, rawBody: string) {
      const signature =
        headers.get("stripe-signature") ??
        headers.get("x-square-hmacsha256-signature") ??
        headers.get("paypal-transmission-sig") ??
        "";
      if (!signature) return { ok: false };
      void rawBody;
      return { ok: false, eventId: undefined };
    },
  };
}

export const stripeAdapter = notConfigured("stripe");
export const squareAdapter = notConfigured("square");
export const paypalAdapter = notConfigured("paypal");

export function verifyStripeWebhookPlaceholder(secret: string | undefined): boolean {
  return Boolean(secret?.length);
}