import { describe, expect, it } from "vitest";
import {
  buildDeskQuoteRequestWhatsAppMessage,
  buildStudentWhatsAppUpdateMessage,
  buildWhatsAppUrl,
  formatGhanaWhatsAppPhone,
} from "@/lib/notifications/whatsapp";
import { pushSubscriptionSchema } from "@/lib/push/web-push";

describe("Student-to-manager WhatsApp quote request formatter", () => {
  it("formats a structured message with emojis, dividers, and student/room details", () => {
    const msg = buildDeskQuoteRequestWhatsAppMessage({
      quoteNo: "QT-2026-100001",
      semesterName: "2027/2028 · Sem 2",
      status: "quote_requested",
      submittedAt: "2026-12-28T22:55:00.000Z",
      categoryName: "2 in 1 Standard with Kitchen",
      floorPreference: "Any available floor",
      priceSnapshotPesewas: 1_500_000,
      notes: "Quiet floor preferred",
      studentInfo: {
        fullName: "Akayete Benedict",
        gender: "male",
        institutionName: "UPSA",
        studentNumber: "10334595",
        programme: "BSc Accounting",
        level: "L300",
        phone: "0241234567",
        email: "akayete@upsamail.edu.gh",
      },
    });
    expect(msg).toContain("🏨 *TEWU HOSPITALITY*");
    expect(msg).toContain("_New Room Quote Request_");
    expect(msg).toContain("`QT-2026-100001`");
    expect(msg).toContain("👤 *STUDENT DETAILS*");
    expect(msg).toContain("• Gender: Male");
    expect(msg).toContain("🏠 *ROOM REQUEST*");
    expect(msg).toContain("15,000.00");
    expect(msg).toContain("Quiet floor preferred");
  });

  it("adapts header and omits optional lines on follow-ups", () => {
    const msg = buildDeskQuoteRequestWhatsAppMessage({
      quoteNo: "QT-2026-100002",
      semesterName: "2027/2028 · Sem 2",
      status: "quoted",
      submittedAt: "2026-12-28T22:55:00.000Z",
      categoryName: "1 in 1 Standard",
      floorPreference: "2nd Floor",
      priceSnapshotPesewas: 2_000_000,
      quotedAmountPesewas: 2_000_000,
    });
    expect(msg).toContain("_Quote Request Follow-Up_");
    expect(msg).toContain("Official Quoted Fee");
    expect(msg).not.toContain("👤 *STUDENT DETAILS*");
  });
});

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
    expect(quoted).toContain("🏨 *TEWU HOSPITALITY*");
    expect(quoted).toContain("_Official Room Quote Ready_");
    expect(quoted).toContain("QT-2026-100001");
    expect(quoted).toContain("15,000.00");
    expect(quoted).toContain("Fidelity Bank 1070035471818");
    expect(quoted).toContain("https://tewuhospitality.vercel.app/student/apply");
    expect(quoted).toContain("+233 27 559 9559");

    const url = buildWhatsAppUrl("0275599559", quoted);
    expect(url).toMatch(/^https:\/\/wa\.me\/233275599559\?text=/);

    const paid = buildStudentWhatsAppUpdateMessage({
      studentName: "Akayete Benedict",
      quoteNo: "QT-2026-100001",
      categoryName: "2 in 1 Standard with Kitchen",
      status: "paid_confirmed",
      paymentReference: "FID-1234",
    });
    expect(paid).toContain("_Bank Payment Confirmed_");
    expect(paid).toContain("FID-1234");
    expect(paid).toContain("✅");

    const alloc = buildStudentWhatsAppUpdateMessage({
      studentName: "Ama Asante",
      quoteNo: "QT-2026-100002",
      categoryName: "1 in 1 Standard",
      status: "allocated",
      roomNumber: "102",
      bedNumber: "Bed A",
      floor: "1st Floor",
    });
    expect(alloc).toContain("_Room & Bed Assigned_");
    expect(alloc).toContain("🎉");
    expect(alloc).toContain("Room: 102");
    expect(alloc).toContain("Bed: Bed A");
    expect(alloc).toContain("https://tewuhospitality.vercel.app/student/room");

    const rejected = buildStudentWhatsAppUpdateMessage({
      studentName: "Ama Asante",
      quoteNo: "QT-2026-100003",
      categoryName: "1 in 1 Standard",
      status: "rejected",
      reason: "Category full for this semester",
    });
    expect(rejected).toContain("_Quote Request Update_");
    expect(rejected).toContain("Category full for this semester");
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
