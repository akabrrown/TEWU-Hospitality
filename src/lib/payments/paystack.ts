import crypto from "node:crypto";
import type { PaymentRecord } from "@/lib/domain/types";

export function computePaystackSignature(rawBody: string, secret: string): string {
  return crypto.createHmac("sha512", secret).update(rawBody, "utf8").digest("hex");
}

export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = computePaystackSignature(rawBody, secret);
  const sigBuf = Buffer.from(signatureHeader.trim(), "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export interface ReconciliationSummary {
  gatewayConfirmedPesewas: number;
  approvedOnlinePesewas: number;
  approvedOfflinePesewas: number;
  unmatchedPesewas: number;
  status: "matched" | "mismatch";
  unmatchedPayments: PaymentRecord[];
}

export function computeDailyReconciliation(
  payments: PaymentRecord[]
): ReconciliationSummary {
  const gatewayConfirmed = payments.filter(
    (p) => p.channel === "online" && p.gatewayStatus === "confirmed"
  );
  const approvedOnline = gatewayConfirmed.filter((p) => p.decision === "approved");
  const approvedOffline = payments.filter(
    (p) => p.channel === "offline" && p.decision === "approved"
  );
  const unmatchedPayments = payments.filter(
    (p) =>
      (p.channel === "online" && p.gatewayStatus === "confirmed" && p.decision !== "approved") ||
      (p.channel === "offline" && p.decision === "pending")
  );

  const gatewayConfirmedPesewas = gatewayConfirmed.reduce(
    (s, p) => s + p.amountPesewas,
    0
  );
  const approvedOnlinePesewas = approvedOnline.reduce(
    (s, p) => s + p.amountPesewas,
    0
  );
  const approvedOfflinePesewas = approvedOffline.reduce(
    (s, p) => s + p.amountPesewas,
    0
  );
  const unmatchedPesewas = unmatchedPayments.reduce(
    (s, p) => s + p.amountPesewas,
    0
  );

  return {
    gatewayConfirmedPesewas,
    approvedOnlinePesewas,
    approvedOfflinePesewas,
    unmatchedPesewas,
    status: unmatchedPesewas === 0 ? "matched" : "mismatch",
    unmatchedPayments,
  };
}
