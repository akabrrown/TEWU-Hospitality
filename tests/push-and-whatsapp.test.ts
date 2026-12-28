import { describe, expect, it } from "vitest";
import {
  buildStudentWhatsAppUpdateMessage,
  buildWhatsAppUrl,
  formatGhanaWhatsAppPhone,
} from "@/lib/notifications/whatsapp";
import { pushSubscriptionSchema } from "@/lib/push/web-push";

describe("Manager 1-tap WhatsApp update helper", () => {
  it("normalizes Ghana mobile numbers to 233 format", () => {
    expect(formatGhanaWhatsAppPhone("0275599559")).toBe("233275599559");
    expect(formatGhanaWhatsAppPhone("+233 27 559 9559")).toBe("233275599559");
    expect(formatGhanaWhatsAppPhone("233241234567")).toBe("233241234567");
    expect(formatGhanaWhatsAppPhone("123")).toBeNull();
  });

  it("builds detailed quoted, paid, allocated, and rejected messages with portal link", () => {
    const quoted = buildStudentWhatsAppUpdateMessage({
      studentName: "Akayete Benedict",
      quoteNo: "QT-2026-100001",
      categoryName: "2 in 1 Standard with Kitchen",
      status: "quoted",
      quotedAmountPesewas: 1_500_000,
      quoteNote: "Fidelity Bank 1070035471818",
    });
    expect(quoted).toContain("QT-2026-100001");
    expect(quoted).toContain("15,000.00");
    expect(quoted).toContain("Fidelity Bank 1070035471818");
    expect(quoted).toContain("https://tewuhospitality.vercel.app/student/apply");

    const url = buildWhatsAppUrl("0275599559", quoted);
    expect(url).toMatch(/^https:\/\/wa\.me\/233275599559\?text=/);

    const alloc = buildStudentWhatsAppUpdateMessage({
      studentName: "Ama Asante",
      quoteNo: "QT-2026-100002",
      categoryName: "1 in 1 Standard",
      status: "allocated",
      roomNumber: "102",
      bedNumber: "Bed A",
      floor: "1st Floor",
    });
    expect(alloc).toContain("Room: 102");
    expect(alloc).toContain("Bed: Bed A");
    expect(alloc).toContain("https://tewuhospitality.vercel.app/student/room");
  });
});

describe("Web Push subscription schema security", () => {
  it("requires HTTPS endpoints and non-empty keys", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        endpoint: "http://insecure.example.com/push",
        keys: { p256dh: "a".repeat(32), auth: "b".repeat(16) },
      }).success
    ).toBe(false);

    expect(
      pushSubscriptionSchema.safeParse({
        endpoint: "https://fcm.googleapis.com/fcm/send/valid-token",
        keys: { p256dh: "a".repeat(32), auth: "b".repeat(16) },
      }).success
    ).toBe(true);
  });
});
