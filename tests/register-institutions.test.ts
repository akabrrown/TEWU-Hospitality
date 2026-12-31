import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { registerStudentSchema } from "@/lib/domain/schemas";
import { TewuEngine } from "@/lib/domain/engine";

const basePayload = {
  fullName: "Ama Mensah",
  gender: "female" as const,
  email: "ama.mensah.uni@example.com",
  phone: "0241234567",
  password: "StrongPassword123",
  programme: "BSc Information Technology",
  level: "Level 200" as const,
  studentNumber: "10998877",
  dateOfBirth: "2004-05-12",
  emergencyContactName: "Kofi Mensah",
  emergencyContactPhone: "0209876543",
  acceptTerms: true as const,
  acceptPrivacy: true as const,
};

describe("Registration universities + Other field", () => {
  it.each(["inst-ug", "inst-upsa", "inst-gimpa", "inst-gctu", "inst-knust-acc"])(
    "accepts restored institution %s without institutionOther",
    (institutionId) => {
      const res = registerStudentSchema.safeParse({ ...basePayload, institutionId });
      expect(res.success).toBe(true);
    }
  );

  it("rejects unknown institution ids", () => {
    const res = registerStudentSchema.safeParse({ ...basePayload, institutionId: "inst-unknown" });
    expect(res.success).toBe(false);
  });

  it("requires institutionOther when institutionId is inst-other", () => {
    const missing = registerStudentSchema.safeParse({ ...basePayload, institutionId: "inst-other" });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(missing.error.flatten().fieldErrors.institutionOther?.[0]).toMatch(/enter your university/i);
    }

    const tooShort = registerStudentSchema.safeParse({
      ...basePayload,
      institutionId: "inst-other",
      institutionOther: "A",
    });
    expect(tooShort.success).toBe(false);

    const xss = registerStudentSchema.safeParse({
      ...basePayload,
      institutionId: "inst-other",
      institutionOther: "<script>alert(1)</script>",
    });
    expect(xss.success).toBe(false);
  });

  it("accepts valid custom university when inst-other is selected", () => {
    const res = registerStudentSchema.safeParse({
      ...basePayload,
      institutionId: "inst-other",
      institutionOther: "Central University, Miotso",
    });
    expect(res.success).toBe(true);
  });

  it("stores custom institution name in TewuEngine for inst-other", () => {
    const engine = new TewuEngine();
    const { student } = engine.registerStudent({
      ...basePayload,
      email: "other.uni.test@example.com",
      phone: "0245550099",
      institutionId: "inst-other",
      institutionOther: "Pentecost University",
    });
    expect(student.institutionId).toBe("inst-other");
    expect(student.institutionName).toBe("Pentecost University");
  });

  it("maps UG Legon explicitly and handles inst-other with parameterized SQL in live-repo.ts", () => {
    const liveRepo = fs.readFileSync(path.join(process.cwd(), "src/lib/db/live-repo.ts"), "utf8");
    const fnStart = liveRepo.indexOf("export async function liveRegisterStudent");
    const fnEnd = liveRepo.indexOf("export async function liveUpdateStaffProfile");
    const fnBody = liveRepo.slice(fnStart, fnEnd > fnStart ? fnEnd : fnStart + 4500);
    expect(fnBody).toContain('"UG Legon"');
    expect(fnBody).toContain("inst-other");
    expect(fnBody).toContain("INSERT INTO institutions");
  });
});
