import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  areDemoAccountsEnabled,
  areWipStudentModulesEnabled,
  getDataMode,
  isLiveMode,
} from "@/lib/runtime/env";
import { TewuEngine, DomainError } from "@/lib/domain/engine";
import { loadLocalStoreSnapshot, saveLocalStoreSnapshot } from "@/lib/domain/local-store";
import {
  createQuoteRequestSchema,
  markQuotePaidSchema,
  rejectQuoteSchema,
  sendQuoteSchema,
} from "@/lib/domain/schemas";

const ORIGINAL_ENV = { ...process.env };

function restoreEnv() {
  vi.unstubAllEnvs();
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL_ENV);
}

describe("Runtime isolation & WIP feature gates", () => {
  afterEach(() => {
    restoreEnv();
  });

  it("forces live mode on Vercel and hides WIP student modules & demo accounts", () => {
    delete process.env.TEWU_DATA_MODE;
    delete process.env.ENABLE_WIP_STUDENT_MODULES;
    delete process.env.ENABLE_DEMO_ACCOUNTS;
    process.env.VERCEL = "1";

    expect(getDataMode("tewu-hospitality.vercel.app")).toBe("live");
    expect(isLiveMode("tewu-hospitality.vercel.app")).toBe(true);
    expect(areWipStudentModulesEnabled("tewu-hospitality.vercel.app")).toBe(false);
    expect(areDemoAccountsEnabled("tewu-hospitality.vercel.app")).toBe(false);
  });

  it("uses isolated local mode on localhost and enables WIP modules & demo accounts", () => {
    delete process.env.TEWU_DATA_MODE;
    delete process.env.VERCEL;
    delete process.env.ENABLE_WIP_STUDENT_MODULES;
    delete process.env.ENABLE_DEMO_ACCOUNTS;
    vi.stubEnv("NODE_ENV", "development");

    expect(getDataMode("localhost:3000")).toBe("local");
    expect(isLiveMode("localhost:3000")).toBe(false);
    expect(areWipStudentModulesEnabled("localhost:3000")).toBe(true);
    expect(areDemoAccountsEnabled("localhost:3000")).toBe(true);
    expect(areWipStudentModulesEnabled("127.0.0.1:3000")).toBe(true);
  });

  it("seeds ZERO mock operational rows when constructed in live mode", () => {
    process.env.TEWU_DATA_MODE = "live";
    const engine = new TewuEngine();

    expect(engine.rooms.length).toBe(79);
    expect(engine.beds.length).toBe(150);
    expect(engine.users.length).toBe(0);
    expect(engine.students.length).toBe(0);
    expect(engine.bookings.length).toBe(0);
    expect(engine.allocations.length).toBe(0);
    expect(engine.payments.length).toBe(0);
    expect(engine.laundryRequests.length).toBe(0);
    expect(engine.visitors.length).toBe(0);
  });
});

describe("RFQ validation schemas", () => {
  it("validates create quote request strictly", () => {
    expect(
      createQuoteRequestSchema.safeParse({
        categorySlug: "2-in-1-standard",
        floorPreference: "any",
        acceptHouseRules: false,
      }).success
    ).toBe(false);

    expect(
      createQuoteRequestSchema.safeParse({
        categorySlug: "2-in-1-standard",
        floorPreference: "1st Floor",
        notes: "Quiet corner preferred",
        acceptHouseRules: true,
      }).success
    ).toBe(true);
  });

  it("validates send quote, mark paid, and reject schemas", () => {
    expect(sendQuoteSchema.safeParse({ quotedAmountGhs: -100 }).success).toBe(false);
    expect(sendQuoteSchema.safeParse({ quotedAmountGhs: 10_000, quoteNote: "Bank Transfer" }).success).toBe(true);

    expect(markQuotePaidSchema.safeParse({ paymentReference: "a" }).success).toBe(false);
    expect(markQuotePaidSchema.safeParse({ paymentReference: "GCB-9948210", amountGhs: 10_000 }).success).toBe(true);

    expect(rejectQuoteSchema.safeParse({ reason: "x" }).success).toBe(false);
    expect(rejectQuoteSchema.safeParse({ reason: "Room category full this semester" }).success).toBe(true);
  });
});

describe("End-to-end RFQ lifecycle & same-gender lock", () => {
  afterEach(() => {
    restoreEnv();
  });

  it("runs register -> request quote -> send quote -> mark paid -> allocate -> blocks opposite gender -> persists local JSON", () => {
    const tmpFile = path.join(os.tmpdir(), `tewu-test-store-${Date.now()}.json`);
    process.env.TEWU_DATA_MODE = "local";
    process.env.TEWU_LOCAL_STORE_PATH = tmpFile;

    try {
      const engine = new TewuEngine();
      const manager = engine.users.find((u) => u.role === "manager")!;
      expect(manager).toBeTruthy();

      const female = engine.registerStudent({
        fullName: "Esi Mensah",
        gender: "female",
        email: "esi.mensah.test@ug.edu.gh",
        phone: "0245550101",
        password: "Password@123",
        institutionId: "inst-ug",
        programme: "BSc Computer Science",
        level: "200",
        studentNumber: "10998877",
        dateOfBirth: "2004-03-14",
        emergencyContactName: "Kofi Mensah",
        emergencyContactPhone: "0245550102",
      });

      const male = engine.registerStudent({
        fullName: "Yaw Boateng",
        gender: "male",
        email: "yaw.boateng.test@upsa.edu.gh",
        phone: "0245550201",
        password: "Password@123",
        institutionId: "inst-upsa",
        programme: "BSc Accounting",
        level: "300",
        studentNumber: "10998899",
        dateOfBirth: "2003-08-20",
        emergencyContactName: "Ama Boateng",
        emergencyContactPhone: "0245550202",
      });

      const quoteF = engine.createQuoteRequest(
        female.student.id,
        female.user.id,
        "2-in-1-standard",
        { floorPreference: "1st Floor", notes: "Prefer morning sunlight" }
      );
      expect(quoteF.status).toBe("quote_requested");
      expect(quoteF.quoteNo).toMatch(/^QT-/);

      expect(() =>
        engine.createQuoteRequest(female.student.id, female.user.id, "1-in-1-standard", {
          floorPreference: "any",
        })
      ).toThrow(DomainError);

      const sentF = engine.sendQuote(
        quoteF.id,
        manager.id,
        manager.role,
        1_050_000,
        "Transfer to Tewu Bank account using quote reference."
      );
      expect(sentF.status).toBe("quoted");
      expect(sentF.quotedAmountPesewas).toBe(1_050_000);

      const openSharedRoom = engine.rooms.find(
        (r) =>
          r.categorySlug === "2-in-1-standard" &&
          r.capacity === 2 &&
          engine.getRoomGender(r.id) === "open"
      )!;
      const roomBeds = engine.beds.filter((b) => b.roomId === openSharedRoom.id);
      expect(roomBeds.length).toBe(2);

      expect(() =>
        engine.allocateBed(quoteF.id, roomBeds[0]!.id, manager.id, manager.role)
      ).toThrow(DomainError);

      const paidF = engine.markQuotePaid(quoteF.id, manager.id, manager.role, "GCB-TEST-8841");
      expect(paidF.status).toBe("paid_confirmed");

      const allocF = engine.allocateBed(quoteF.id, roomBeds[0]!.id, manager.id, manager.role);
      expect(allocF.status).toBe("confirmed");
      expect(engine.bookings.find((b) => b.id === quoteF.id)?.status).toBe("allocated");
      expect(engine.getRoomGender(openSharedRoom.id)).toBe("female");

      const quoteM = engine.createQuoteRequest(male.student.id, male.user.id, "2-in-1-standard", {
        floorPreference: "any",
      });
      engine.sendQuote(quoteM.id, manager.id, manager.role, 1_000_000);
      engine.markQuotePaid(quoteM.id, manager.id, manager.role, "GCB-TEST-9902");

      try {
        engine.allocateBed(quoteM.id, roomBeds[1]!.id, manager.id, manager.role);
        throw new Error("Expected gender lock error");
      } catch (err) {
        expect(err).toBeInstanceOf(DomainError);
        expect((err as DomainError).status).toBe(409);
        expect((err as DomainError).code).toBe("room.gender_mismatch");
      }

      saveLocalStoreSnapshot({
        version: 2,
        savedAt: new Date().toISOString(),
        seq: 100,
        settings: engine.settings,
        categoryPriceOverrides: Array.from(engine.categoryPriceOverrides.entries()),
        users: engine.users,
        students: engine.students,
        rooms: engine.rooms,
        beds: engine.beds,
        documents: engine.documents,
        bookings: engine.bookings,
        allocations: engine.allocations,
        invoices: engine.invoices,
        payments: engine.payments,
        receipts: engine.receipts,
        laundryRequests: engine.laundryRequests,
        maintenanceRequests: engine.maintenanceRequests,
        visitors: engine.visitors,
        visitorPasses: engine.visitorPasses,
        inspections: engine.inspections,
        incidents: engine.incidents,
        consents: engine.consents,
        notifications: engine.notifications,
        notificationPrefs: Array.from(engine.notificationPrefs.entries()),
        complaints: engine.complaints,
        expenses: engine.expenses,
        refunds: engine.refunds,
        announcements: engine.announcements,
        auditLogs: engine.auditLogs,
        dataRequests: engine.dataRequests,
      });

      const reloaded = loadLocalStoreSnapshot();
      expect(reloaded).not.toBeNull();
      const reloadedBookings = (reloaded?.bookings ?? []) as { id: string; status: string }[];
      const reloadedAllocs = (reloaded?.allocations ?? []) as { id: string }[];
      expect(reloadedBookings.some((b) => b.id === quoteF.id && b.status === "allocated")).toBe(true);
      expect(reloadedAllocs.some((a) => a.id === allocF.id)).toBe(true);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  });
});
