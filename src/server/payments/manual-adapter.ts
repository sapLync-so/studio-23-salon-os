import type { PaymentAdapter, CheckoutInput, CheckoutResult } from "@/server/payments/types";

export function createManualPaymentAdapter(config: { url: string; label: string; instructions: string }): PaymentAdapter {
  return {
    provider: "manual_link",
    async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
      const url = config.url.trim();
      return {
        provider: "manual_link",
        status: url ? "pending" : "unpaid",
        checkoutUrl: url || null,
        externalId: null,
      };
    },
    async verifyWebhook() {
      return { ok: false };
    },
  };
}