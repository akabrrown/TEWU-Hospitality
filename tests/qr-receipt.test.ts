import { describe, expect, it } from "vitest";
import { generateReceiptQrDataUrl, getReceiptVerifyUrl } from "@/lib/qr";
import { computeReceiptSecurityProof } from "@/lib/receipt-security";

describe("Official QR Receipt Generator & Cryptographic Seal (FR-F6)", () => {
  it("builds a canonical verification URL and encodes a valid PNG data URI QR code", async () => {
    const url = getReceiptVerifyUrl("TEWU-VRF-8841A");
    expect(url).toContain("/receipts/verify/TEWU-VRF-8841A");

    const dataUrl = await generateReceiptQrDataUrl("TEWU-VRF-8841A");
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(dataUrl.length).toBeGreaterThan(200);
  });

  it("generates a deterministic HMAC-SHA256 encrypted watermark digest that detects 1-pesewa tampering", () => {
    const original = computeReceiptSecurityProof({
      receiptNo: "TW-2026-000101",
      publicCode: "TEWU-VRF-8841A",
      amountPesewas: 1_700_000,
      issuedAt: "2026-08-17T09:15:00Z",
    });
    const repeat = computeReceiptSecurityProof({
      receiptNo: "TW-2026-000101",
      publicCode: "TEWU-VRF-8841A",
      amountPesewas: 1_700_000,
      issuedAt: "2026-08-17T09:15:00Z",
    });
    const tampered = computeReceiptSecurityProof({
      receiptNo: "TW-2026-000101",
      publicCode: "TEWU-VRF-8841A",
      amountPesewas: 1_700_001,
      issuedAt: "2026-08-17T09:15:00Z",
    });

    expect(original.fullHex).toBe(repeat.fullHex);
    expect(original.fullHex).not.toBe(tampered.fullHex);
    expect(original.shortDigest).toMatch(/^SIG-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  });
});
