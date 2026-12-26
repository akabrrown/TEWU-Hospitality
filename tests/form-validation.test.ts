import { describe, expect, it } from "vitest";
import {
  loginSchema,
  registerStudentSchema,
  createPaymentSchema,
  createVisitorSchema,
  decidePaymentSchema,
  contactInquirySchema,
} from "@/lib/domain/schemas";

describe("Client & Server Shared Zod Field Validation", () => {
  it("rejects malformed login inputs with clear field errors", () => {
    const res = loginSchema.safeParse({ identifier: "ab", password: "123" });
    expect(res.success).toBe(false);
    if (!res.success) {
      const errs = res.error.flatten().fieldErrors;
      expect(errs.identifier?.[0]).toMatch(/email or phone/i);
      expect(errs.password?.[0]).toMatch(/at least 6/i);
    }
  });

  it("validates Ghana phone format, email, password, and unticked consent checkboxes on signup", () => {
    const res = registerStudentSchema.safeParse({
      fullName: "A",
      email: "not-an-email",
      phone: "12345",
      password: "short",
      institutionId: "inst-ug",
      programme: "B",
      level: "Level 100",
      studentNumber: "12",
      dateOfBirth: "bad-date",
      emergencyContactName: "",
      emergencyContactPhone: "123",
      acceptTerms: false,
      acceptPrivacy: false,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const errs = res.error.flatten().fieldErrors;
      expect(errs.fullName).toBeDefined();
      expect(errs.email).toBeDefined();
      expect(errs.phone?.[0]).toMatch(/Ghana phone/i);
      expect(errs.password?.[0]).toMatch(/at least 8/i);
      expect(errs.acceptTerms).toBeDefined();
      expect(errs.acceptPrivacy).toBeDefined();
    }
  });

  it("rejects non-positive payment amounts and missing rejection notes", () => {
    const payRes = createPaymentSchema.safeParse({
      invoiceId: "inv-1",
      amountPesewas: 0,
      method: "momo",
      channel: "online",
      idempotencyKey: "short",
    });
    expect(payRes.success).toBe(false);

    const rejectRes = decidePaymentSchema.safeParse({
      decision: "rejected",
      note: "",
    });
    expect(rejectRes.success).toBe(false);
  });

  it("enforces exact 4-character visitor ID last4 rule", () => {
    const bad = createVisitorSchema.safeParse({
      visitorName: "Kofi",
      idType: "Ghana Card",
      idLast4: "GHA-123456789",
      hostStudentId: "stu-1",
    });
    expect(bad.success).toBe(false);
  });

  it("validates public contact inquiry fields strictly", () => {
    const bad = contactInquirySchema.safeParse({
      fullName: "A",
      email: "bad-email",
      phone: "123",
      topic: "Book a Residence Tour",
      message: "Hi",
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      const errs = bad.error.flatten().fieldErrors;
      expect(errs.fullName).toBeDefined();
      expect(errs.email).toBeDefined();
      expect(errs.phone?.[0]).toMatch(/Ghana phone/i);
      expect(errs.message).toBeDefined();
    }
  });
});
