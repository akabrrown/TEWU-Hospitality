import { describe, expect, it } from "vitest";
import {
  computeDailyReconciliation,
  computePaystackSignature,
  verifyPaystackSignature,
} from "@/lib/payments/paystack";
import { TewuEngine } from "@/lib/domain/engine";

describe("Paystack Webhook Security & Daily Reconciliation (FR-F10)", () => {
  it("verifies valid HMAC-SHA512 signatures and rejects forged or missing ones", () => {
    const secret = "sk_test_tewu_secret_key";
    const body = JSON.stringify({ event: "charge.success", data: { reference: "PSK-123" } });
    const validSig = computePaystackSignature(body, secret);

    expect(verifyPaystackSignature(body, validSig, secret)).toBe(true);
    expect(verifyPaystackSignature(body, "forged-sig", secret)).toBe(false);
    expect(verifyPaystackSignature(body, null, secret)).toBe(false);
    expect(verifyPaystackSignature(`${body} `, validSig, secret)).toBe(false);
  });

  it("flags gateway-confirmed payments awaiting management approval as reconciliation delta", () => {
    const engine = new TewuEngine();
    const rec = computeDailyReconciliation(engine.payments);

    // Seeded pending bank payments awaiting management approval (pay-3 GH₵ 4,000 + pay-4 GH₵ 10,000 = GH₵ 14,000)
    expect(rec.status).toBe("mismatch");
    expect(rec.unmatchedPesewas).toBe(1_400_000);
    expect(rec.unmatchedPayments.some((p) => p.id === "pay-3")).toBe(true);

    // Once manager approves pending bank payments (pay-3 & pay-4), reconciliation balances to 0
    engine.decidePayment("pay-3", "usr-manager-1", "manager", "approved", "Matched bank transfer");
    engine.decidePayment("pay-4", "usr-manager-1", "manager", "approved", "Matched bank slip");
    const after = computeDailyReconciliation(engine.payments);
    expect(after.status).toBe("matched");
    expect(after.unmatchedPesewas).toBe(0);
  });
});
