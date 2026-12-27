import { describe, expect, it } from "vitest";
import { TewuEngine, DomainError } from "@/lib/domain/engine";
import { verifyPassword } from "@/lib/auth/session";
import { changePasswordSchema, registerStudentSchema } from "@/lib/domain/schemas";

describe("Dynamic Room-Level Gender Lock & Manager-Led Allocation", () => {
  it("defaults allocationMode to manager_assigns so students cannot create mixed-gender rooms", () => {
    const engine = new TewuEngine();
    expect(engine.settings.allocationMode).toBe("manager_assigns");
  });

  it("requires gender on student registration schema", () => {
    const res = registerStudentSchema.safeParse({
      fullName: "Kofi Mensah",
      email: "kofi@ug.edu.gh",
      phone: "0244123456",
      password: "Password1",
      institutionId: "inst-ug",
      programme: "BSc IT",
      level: "Level 200",
      studentNumber: "UG123456",
      dateOfBirth: "2004-04-10",
      emergencyContactName: "Grace Mensah",
      emergencyContactPhone: "0201112233",
      acceptTerms: true,
      acceptPrivacy: true,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.gender).toBeDefined();
    }
  });

  it("locks a shared room to the first occupant's gender and blocks opposite-gender allocation with 409", () => {
    const engine = new TewuEngine();

    // Register 2 female students and 1 male student
    const f1 = engine.registerStudent({
      fullName: "Esi Boateng",
      gender: "female",
      email: "esi.boateng@ug.edu.gh",
      phone: "0559100001",
      password: "Password1",
      institutionId: "inst-ug",
      programme: "BA English",
      level: "Level 200",
      studentNumber: "UG77001",
      dateOfBirth: "2004-02-12",
      emergencyContactName: "Mrs. Boateng",
      emergencyContactPhone: "0244000001",
    });
    const m1 = engine.registerStudent({
      fullName: "Kwadwo Darko",
      gender: "male",
      email: "kwadwo.darko@ug.edu.gh",
      phone: "0559100002",
      password: "Password1",
      institutionId: "inst-ug",
      programme: "BSc Math",
      level: "Level 200",
      studentNumber: "UG77002",
      dateOfBirth: "2004-03-14",
      emergencyContactName: "Mr. Darko",
      emergencyContactPhone: "0244000002",
    });
    const f2 = engine.registerStudent({
      fullName: "Adwoa Sarfo",
      gender: "female",
      email: "adwoa.sarfo@ug.edu.gh",
      phone: "0559100003",
      password: "Password1",
      institutionId: "inst-ug",
      programme: "BSc Nursing",
      level: "Level 300",
      studentNumber: "UG77003",
      dateOfBirth: "2003-07-08",
      emergencyContactName: "Mrs. Sarfo",
      emergencyContactPhone: "0244000003",
    });

    // Find an empty 2-in-1 room
    const emptySharedRoom = engine.rooms.find(
      (r) =>
        r.categorySlug === "2-in-1-standard" &&
        r.status === "available" &&
        engine.getRoomGender(r.id) === "open"
    )!;
    expect(emptySharedRoom).toBeDefined();
    expect(engine.getRoomGender(emptySharedRoom.id)).toBe("open");

    const [bed1, bed2] = engine.beds.filter((b) => b.roomId === emptySharedRoom.id);
    expect(bed1).toBeDefined();
    expect(bed2).toBeDefined();

    // Submit and approve bookings for all three
    const bF1 = engine.submitBooking(f1.student.id, f1.user.id, "2-in-1-standard", {});
    const bM1 = engine.submitBooking(m1.student.id, m1.user.id, "2-in-1-standard", {});
    const bF2 = engine.submitBooking(f2.student.id, f2.user.id, "2-in-1-standard", {});

    engine.reviewBooking(bF1.id, "usr-manager-1", "manager", "approve");
    engine.reviewBooking(bM1.id, "usr-manager-1", "manager", "approve");
    engine.reviewBooking(bF2.id, "usr-manager-1", "manager", "approve");

    // 1. Place Female student 1 into Bed 1 -> room locks to "female"
    engine.allocateBed(bF1.id, bed1!.id, "usr-manager-1", "manager");
    expect(engine.getRoomGender(emptySharedRoom.id)).toBe("female");

    // 2. Attempting to place Male student into Bed 2 MUST throw 409 room.gender_mismatch
    let caught: unknown;
    try {
      engine.allocateBed(bM1.id, bed2!.id, "usr-manager-1", "manager");
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(DomainError);
    expect((caught as DomainError).status).toBe(409);
    expect((caught as DomainError).code).toBe("room.gender_mismatch");

    // 3. Male availability query hides that female-locked room
    const maleVisibleRooms = engine.getAvailableRoomsForCategory("2-in-1-standard", "male");
    expect(maleVisibleRooms.some((r) => r.id === emptySharedRoom.id)).toBe(false);

    // 4. Female student 2 CAN be placed into Bed 2
    const alloc2 = engine.allocateBed(bF2.id, bed2!.id, "usr-manager-1", "manager");
    expect(alloc2.bedId).toBe(bed2!.id);
  });
});

describe("6-Role Profiles & Password Security", () => {
  it("updates staff profile and toggles MFA with audit trail", () => {
    const engine = new TewuEngine();
    const updated = engine.updateStaffProfile("usr-porter-1", "porter", {
      name: "Samuel Osei-Mensah",
      phone: "0244990011",
      mfaEnabled: true,
    });
    expect(updated.name).toBe("Samuel Osei-Mensah");
    expect(updated.phone).toBe("0244990011");
    expect(updated.mfaEnabled).toBe(true);
    expect(engine.auditLogs[0]?.action).toBe("profile.staff_updated");
  });

  it("enforces current password verification and strong password rules on changeUserPassword", () => {
    const engine = new TewuEngine();

    // Schema rejects weak password or mismatch
    const badSchema = changePasswordSchema.safeParse({
      currentPassword: "Tewu@2026",
      newPassword: "weak",
      confirmPassword: "weak",
    });
    expect(badSchema.success).toBe(false);

    // Wrong current password rejected
    expect(() =>
      engine.changeUserPassword("usr-manager-1", "manager", "WrongPass1", "NewSecure2027")
    ).toThrow(DomainError);

    // Valid password change updates scrypt hash
    engine.changeUserPassword("usr-manager-1", "manager", "Tewu@2026", "NewSecure2027");
    const mgr = engine.users.find((u) => u.id === "usr-manager-1")!;
    expect(verifyPassword("NewSecure2027", mgr.passwordHash)).toBe(true);
    expect(verifyPassword("Tewu@2026", mgr.passwordHash)).toBe(false);
  });

  it("returns role-specific operational and governance summaries for all 5 staff roles", () => {
    const engine = new TewuEngine();
    const roles = [
      { id: "usr-porter-1", role: "porter" as const },
      { id: "usr-manager-1", role: "manager" as const },
      { id: "usr-owner-1", role: "owner" as const },
      { id: "usr-laundry-1", role: "laundry_staff" as const },
      { id: "usr-admin-1", role: "super_admin" as const },
    ];
    for (const r of roles) {
      const summary = engine.getRoleProfileSummary(r.id, r.role);
      expect(summary.station.length).toBeGreaterThan(5);
      expect(summary.metrics.length).toBe(4);
    }
  });
});
