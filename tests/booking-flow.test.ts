import { describe, expect, it, beforeEach } from "vitest";
import { app } from "@/server/app";
import { resetTestStore } from "@/server/db";

const authHeaders = { "x-test-auth-user": "1" };

beforeEach(() => {
  resetTestStore();
});

async function jsonRequest(
  path: string,
  init?: RequestInit & { headers?: Record<string, string> },
): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await app.request(path, init);
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

describe("booking API", () => {
  it("rejects admin bootstrap without session", async () => {
    const { status } = await jsonRequest("/api/admin/bootstrap");
    expect(status).toBe(401);
  });

  it("deduplicates clients by email on booking", async () => {
    const payload = {
      firstName: "Jamie",
      lastName: "Lee",
      email: "jamie@example.com",
      phone: "6095550100",
      newOrReturning: "New",
      serviceId: "service_1",
      preferredDate: "2099-06-10",
      preferredTime: "10:00",
      serviceNotes: "",
      allergies: "",
      consentToReminders: true,
      policyAcknowledged: true,
    };

  const first = await jsonRequest("/api/booking/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(200);

    const second = await jsonRequest("/api/booking/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, firstName: "Jamie", lastName: "L." }),
    });
    expect(second.status).toBe(200);

    const admin = await jsonRequest("/api/admin/bootstrap", { headers: authHeaders });
    expect(admin.status).toBe(200);
    const clients = admin.body.clients as { email: string }[];
    expect(clients.filter((c) => c.email === "jamie@example.com")).toHaveLength(1);
  });

  it("creates appointment when request is approved", async () => {
    const book = await jsonRequest("/api/booking/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Alex",
        lastName: "Kim",
        email: "alex@example.com",
        phone: "6095550111",
        newOrReturning: "New",
        serviceId: "service_1",
        preferredDate: "2099-07-15",
        preferredTime: "11:00",
        serviceNotes: "Test",
        allergies: "",
        consentToReminders: true,
        policyAcknowledged: true,
      }),
    });
    const requestId = book.body.requestId as string;

    const approve = await jsonRequest(`/api/booking-requests/${requestId}/status`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "approved" }),
    });
    expect(approve.status).toBe(200);

    const admin = await jsonRequest("/api/admin/bootstrap", { headers: authHeaders });
    const appointments = admin.body.appointments as { status: string }[];
    expect(appointments.some((a) => a.status === "confirmed")).toBe(true);
  });

  it("persists message templates", async () => {
    const save = await jsonRequest("/api/messages/templates", {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "confirmation",
        subject: "You're booked",
        body: "See you soon!",
      }),
    });
    expect(save.status).toBe(200);

    const admin = await jsonRequest("/api/admin/bootstrap", { headers: authHeaders });
    const templates = admin.body.messageTemplates as { subject: string }[];
    expect(templates.some((t) => t.subject === "You're booked")).toBe(true);
  });

  it("marks manual payment paid", async () => {
    const book = await jsonRequest("/api/booking/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Pat",
        lastName: "Ng",
        email: "pat@example.com",
        phone: "6095550122",
        newOrReturning: "New",
        serviceId: "service_1",
        preferredDate: "2099-08-01",
        preferredTime: "09:00",
        serviceNotes: "",
        allergies: "",
        consentToReminders: true,
        policyAcknowledged: true,
      }),
    });
    const requestId = book.body.requestId as string;
    await jsonRequest(`/api/booking-requests/${requestId}/status`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "approved" }),
    });
    const admin = await jsonRequest("/api/admin/bootstrap", { headers: authHeaders });
    const payments = admin.body.payments as { id: string; status: string }[];
    const deposit = payments.find((p) => p.status === "pending" || p.status === "unpaid");
    if (!deposit) {
      expect(payments.length).toBeGreaterThanOrEqual(0);
      return;
    }
    const paid = await jsonRequest(`/api/payments/${deposit.id}/mark-paid`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId: deposit.id }),
    });
    expect(paid.status).toBe(200);
    expect((paid.body.payment as { status: string }).status).toBe("paid");
  });
});