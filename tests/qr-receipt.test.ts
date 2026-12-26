import { describe, expect, it } from "vitest";
import { generateReceiptQrDataUrl, getReceiptVerifyUrl } from "@/lib/qr";

describe("Official QR Receipt Generator (FR-F6)", () => {
  it("builds a canonical verification URL and encodes a valid PNG data URI QR code", async () => {
    const url = getReceiptVerifyUrl("TEWU-VRF-8841A");
    expect(url).toContain("/receipts/verify/TEWU-VRF-8841A");

    const dataUrl = await generateReceiptQrDataUrl("TEWU-VRF-8841A");
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(dataUrl.length).toBeGreaterThan(200);
  });
});
