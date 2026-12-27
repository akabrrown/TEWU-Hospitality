import crypto from "node:crypto";

function getReceiptSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  const isHosted = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
  if (isHosted) {
    throw new Error("SESSION_SECRET must be set to a random value of at least 32 characters.");
  }
  return "tewu-hms-dev-session-secret-change-in-production-32bytes";
}

export interface ReceiptSecurityProof {
  shortDigest: string;
  fullHex: string;
  watermarkToken: string;
}

export function computeReceiptSecurityProof(input: {
  receiptNo: string;
  publicCode: string;
  amountPesewas: number;
  issuedAt: string;
}): ReceiptSecurityProof {
  const canonical = [
    "TEWU-HMS-V1",
    input.receiptNo.trim().toUpperCase(),
    input.publicCode.trim().toUpperCase(),
    String(input.amountPesewas),
    input.issuedAt,
  ].join("|");

  const fullHex = crypto
    .createHmac("sha256", getReceiptSecret())
    .update(canonical, "utf8")
    .digest("hex")
    .toUpperCase();

  const shortDigest = `SIG-${fullHex.slice(0, 4)}-${fullHex.slice(4, 8)}-${fullHex.slice(8, 12)}-${fullHex.slice(12, 16)}`;
  const watermarkToken = `${input.receiptNo} | ${fullHex.slice(0, 12)} | TEWU VERIFIED`;

  return {
    shortDigest,
    fullHex,
    watermarkToken,
  };
}
