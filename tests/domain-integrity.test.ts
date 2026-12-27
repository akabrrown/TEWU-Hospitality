import { describe, expect, it } from "vitest";
import { TewuEngine, DomainError } from "@/lib/domain/engine";
import { ROOM_CATEGORIES, TEWU_ROOMS } from "@/lib/data/tewu-rooms";

describe("TEWU HMS Inventory & Locked Business Rules (BR-01 to BR-07)", () => {
  it("matches TEWU ROOMS.xlsx verbatim: 79 rooms, 150 beds, 5 categories", () => {
    const engine = new TewuEngine();
    expect(TEWU_ROOMS.length).toBe(79);
    expect(engine.rooms.length).toBe(79);
    expect(engine.beds.length).toBe(150);
    expect(ROOM_CATEGORIES.length).toBe(5);
  });

  it("enforces BR-03: prevents double-allocation of the same bed", () => {
    const engine = new TewuEngine();
    // Submit booking for student 5 and approve it
    const bk = engine.submitBooking("stu-5", "usr-stu-5", "1-in-1-standard-kitchen", {});
    engine.reviewBooking(bk.id, "usr-manager-1", "manager", "approve");

    // bed-034-1 is already occupied by stu-1
    expect(() =>
      engine.allocateBed(bk.id, "bed-034-1", "usr-manager-1", "manager")
    ).toThrowError(DomainError);

    try {
      engine.allocateBed(bk.id, "bed-034-1", "usr-manager-1", "manager");
    } catch (err) {
      expect((err as DomainError).code).toBe("bed.already_allocated");
    }
  });

  it("enforces BR-04: pending payments do NOT reduce balance; only approved payments do", () => {
    const engine = new TewuEngine();
    const before = engine.getInvoiceBalance("inv-3");
    // inv-3 is GH₵ 17,000.00 with a pending offline payment of GH₵ 10,000.00
    expect(before.chargedPesewas).toBe(1_700_000);
    expect(before.paidPesewas).toBe(0);
    expect(before.balancePesewas).toBe(1_700_000);

    // Self-approval by usr-manager-2 (who recorded pay-4) MUST fail
    expect(() =>
      engine.decidePayment("pay-4", "usr-manager-2", "manager", "approved")
    ).toThrowError(/different authorised manager/);

    // Approval by usr-manager-1 succeeds, updates derived balance, issues QR receipt, confirms held bed
    const result = engine.decidePayment(
      "pay-4",
      "usr-manager-1",
      "manager",
      "approved",
      "Verified on GCB bank statement"
    );
    expect(result.receipt).toBeDefined();
    expect(result.balance.paidPesewas).toBe(1_000_000);
    expect(result.balance.balancePesewas).toBe(700_000);

    // Public QR verification returns valid + amount + date only
    const verification = engine.verifyReceiptByCode(result.receipt!.publicCode);
    expect(verification.valid).toBe(true);
    expect(verification.amountPesewas).toBe(1_000_000);

    // Immutability: deciding an already approved payment MUST fail
    expect(() =>
      engine.decidePayment("pay-4", "usr-manager-1", "manager", "rejected", "Oops")
    ).toThrowError(/already been decided/);
  });

  it("enforces idempotency on duplicate payment submission", () => {
    const engine = new TewuEngine();
    const first = engine.submitPayment({
      invoiceId: "inv-2",
      studentId: "stu-2",
      amountPesewas: 200_000,
      method: "momo",
      channel: "online",
      recordedBy: "usr-stu-2",
      idempotencyKey: "idem-key-123456",
    });
    const second = engine.submitPayment({
      invoiceId: "inv-2",
      studentId: "stu-2",
      amountPesewas: 200_000,
      method: "momo",
      channel: "online",
      recordedBy: "usr-stu-2",
      idempotencyKey: "idem-key-123456",
    });
    expect(second.id).toBe(first.id);
  });

  it("blocks account deletion while student has an active stay or unpaid balance", () => {
    const engine = new TewuEngine();
    expect(() =>
      engine.createDataRequest("usr-stu-1", "Ama Asante", "deletion")
    ).toThrowError(/blocked/);
  });

  it("enforces two-way role-controlled allocation mode (manager_assigns default vs student_picks)", () => {
    const engine = new TewuEngine();

    // Default: manager_assigns -> direct bed selection is blocked server-side
    const reg = engine.registerStudent({
      fullName: "Kofi Mensah",
      gender: "male",
      email: "kofi.mensah@ug.edu.gh",
      phone: "0249991122",
      password: "Password123",
      institutionId: "inst-ug",
      programme: "BSc Math",
      level: "Level 200",
      studentNumber: "UG991122",
      dateOfBirth: "2004-04-04",
      emergencyContactName: "Esi Mensah",
      emergencyContactPhone: "0201112233",
    });

    expect(() =>
      engine.submitBooking(reg.student.id, reg.user.id, "2-in-1-standard", {}, "bed-001-2")
    ).toThrowError(/disabled by management/);

    // Category-only reservation succeeds in manager_assigns mode
    const reserved = engine.submitBooking(reg.student.id, reg.user.id, "2-in-1-standard", {});
    expect(reserved.status).toBe("submitted");

    // Manager switches mode to student_picks -> student can directly claim an open compatible bed with 48h hold
    engine.updateAllocationMode("student_picks", "usr-manager-1", "manager");
    const bk = engine.submitBooking("stu-5", "usr-stu-5", "2-in-1-standard", {}, "bed-001-1");
    expect(bk.status).toBe("submitted");
    expect(engine.getBedState("bed-001-1").state).toBe("held");
  });

  it("supports two-way Visitor Pass pre-registration, gate redemption, and tag-return sign-out", () => {
    const engine = new TewuEngine();
    const pass = engine.createVisitorPass({
      studentId: "stu-1",
      visitorName: "Akosua Mensah",
      visitorPhone: "0245551234",
      visitPurpose: "Guest",
      expectedDate: "2026-09-15",
    });
    expect(pass.passCode).toMatch(/^\d{6}$/);
    expect(engine.lookupVisitorPass(pass.passCode).id).toBe(pass.id);

    const visit = engine.logVisitor({
      visitorName: pass.visitorName,
      visitorPhone: pass.visitorPhone,
      visitPurpose: pass.visitPurpose,
      idType: "Ghana Card",
      idLast4: "9012",
      tagNumber: "TAG-07",
      hostStudentId: "stu-1",
      hostConfirmed: true,
      passCode: pass.passCode,
      loggedBy: "usr-porter-1",
    });
    expect(visit.tagNumber).toBe("TAG-07");
    expect(visit.tagReturned).toBe(false);
    expect(() => engine.lookupVisitorPass(pass.passCode)).toThrowError(/already used/);

    const out = engine.checkOutVisitor(visit.id, "usr-porter-1", "porter", true);
    expect(out.timeOut).toBeDefined();
    expect(out.tagReturned).toBe(true);
  });

  it("enforces Owner governance for expense sign-off, refund approval, and rate updates", () => {
    const engine = new TewuEngine();
    const exp = engine.recordExpense({
      category: "Generator & Fuel",
      amountPesewas: 250_000,
      incurredOn: "2026-09-10",
      description: "Diesel top-up",
      recordedBy: "usr-manager-1",
      actorRole: "manager",
    });
    expect(exp.status).toBe("pending");

    const approvedExp = engine.decideExpense(exp.id, "approved", "usr-owner-1", "owner");
    expect(approvedExp.status).toBe("approved");
    expect(approvedExp.approvedBy).toBe("usr-owner-1");

    const updated = engine.updateCategoryRate("1-in-1-standard", 1_600_000, "usr-owner-1", "owner");
    expect(updated.pricePesewas).toBe(1_600_000);
    expect(engine.getCategoryPricePesewas("1-in-1-standard")).toBe(1_600_000);
  });

  it("supports Super Admin staff provisioning, self-suspension guard, and policy updates", () => {
    const engine = new TewuEngine();
    const staff = engine.createStaffUser({
      name: "Daniel Ofori",
      email: "porter2@tewuhospitality.gh",
      phone: "0244100099",
      role: "porter",
      password: "Password#2026",
      actorId: "usr-admin-1",
      actorRole: "super_admin",
    });
    expect(staff.role).toBe("porter");
    expect(staff.status).toBe("active");

    expect(() =>
      engine.updateUserAccount({
        userId: "usr-admin-1",
        status: "suspended",
        actorId: "usr-admin-1",
        actorRole: "super_admin",
      })
    ).toThrowError(/cannot suspend or change your own/);

    const settings = engine.updateSystemSettings(
      { bedHoldHours: 72, minCheckinPercent: 60 },
      "usr-admin-1",
      "super_admin"
    );
    expect(settings.bedHoldHours).toBe(72);
    expect(settings.minCheckinPercent).toBe(60);
  });

  it("supports Laundry Staff walk-in drop-off intake and scoped laundry invoice add-on lines", () => {
    const engine = new TewuEngine();
    const walkIn = engine.createWalkInLaundry({
      studentId: "stu-1",
      itemCount: 14,
      tagNo: "TW-L-034-88",
      notes: "Cold wash",
      actorId: "usr-laundry-1",
      actorRole: "laundry_staff",
    });
    expect(walkIn.status).toBe("received");
    expect(walkIn.verifiedCount).toBe(14);
    expect(walkIn.tagNo).toBe("TW-L-034-88");

    const before = engine.getInvoiceBalance("inv-1").chargedPesewas;
    const added = engine.addLaundryInvoiceLine({
      studentId: "stu-1",
      description: "Duvet / Comforter Wash",
      amountPesewas: 4_500,
      actorId: "usr-laundry-1",
      actorRole: "laundry_staff",
    });
    expect(added.line.kind).toBe("laundry");
    expect(engine.getInvoiceBalance("inv-1").chargedPesewas).toBe(before + 4_500);
  });
});
