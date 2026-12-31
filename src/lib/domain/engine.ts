import crypto from "node:crypto";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import { ROOM_CATEGORIES, TEWU_ROOMS, getCategoryBySlug, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import type { RoleName } from "@/lib/auth/permissions";
import { isLiveMode } from "@/lib/runtime/env";
import { loadLocalStoreSnapshot, saveLocalStoreSnapshot } from "./local-store";
import type {
  AllocationRecord,
  AnnouncementRecord,
  AuditLogRecord,
  BedRecord,
  BookingRecord,
  ComplaintRecord,
  ConsentRecord,
  DataRequestRecord,
  DocumentKind,
  ExpenseRecord,
  IncidentRecord,
  IncidentStatus,
  InspectionRecord,
  InvoiceRecord,
  LaundryRequestRecord,
  LaundryStatus,
  MaintenanceRecord,
  NotificationPrefs,
  NotificationRecord,
  PaymentRecord,
  ReceiptRecord,
  RefundRecord,
  RoomRecord,
  StudentDocumentRecord,
  StudentGender,
  StudentRecord,
  SystemSettings,
  UserRecord,
  VisitPurpose,
  VisitorPassRecord,
  VisitorRecord,
} from "./types";

export class DomainError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export interface InstitutionOption {
  id: string;
  name: string;
  shortName: string;
}

export const INSTITUTIONS: InstitutionOption[] = [
  { id: "inst-ug", name: "University of Ghana, Legon", shortName: "UG Legon" },
  { id: "inst-upsa", name: "University of Professional Studies, Accra", shortName: "UPSA" },
  { id: "inst-gimpa", name: "Ghana Institute of Management and Public Administration", shortName: "GIMPA" },
  { id: "inst-gctu", name: "Ghana Communication Technology University", shortName: "GCTU" },
  { id: "inst-knust-acc", name: "KNUST Accra City Campus", shortName: "KNUST-ACC" },
];

export interface InvoiceBalanceSummary {
  invoiceId: string;
  chargedPesewas: number;
  paidPesewas: number;
  refundedPesewas: number;
  balancePesewas: number;
}

export class TewuEngine {
  users: UserRecord[] = [];
  students: StudentRecord[] = [];
  rooms: RoomRecord[] = [];
  beds: BedRecord[] = [];
  bookings: BookingRecord[] = [];
  allocations: AllocationRecord[] = [];
  invoices: InvoiceRecord[] = [];
  payments: PaymentRecord[] = [];
  receipts: ReceiptRecord[] = [];
  refunds: RefundRecord[] = [];
  expenses: ExpenseRecord[] = [];
  laundryRequests: LaundryRequestRecord[] = [];
  maintenanceRequests: MaintenanceRecord[] = [];
  visitors: VisitorRecord[] = [];
  visitorPasses: VisitorPassRecord[] = [];
  inspections: InspectionRecord[] = [];
  incidents: IncidentRecord[] = [];
  consents: ConsentRecord[] = [];
  dataRequests: DataRequestRecord[] = [];
  documents: StudentDocumentRecord[] = [];
  announcements: AnnouncementRecord[] = [];
  notifications: NotificationRecord[] = [];
  notificationPrefs = new Map<string, NotificationPrefs>();
  complaints: ComplaintRecord[] = [];
  auditLogs: AuditLogRecord[] = [];
  categoryPriceOverrides = new Map<RoomCategorySlug, number>();
  idempotencyStore = new Map<string, PaymentRecord>();
  webhookEvents = new Set<string>();
  settings: SystemSettings;

  private seq = 410;
  private persistEnabled = false;

  constructor(options?: { seedMockData?: boolean; persistLocal?: boolean }) {
    this.settings = {
      hostelName: "Tewu Hospitality",
      activeAcademicYear: "2027/2028",
      activeSemesterId: "sem-2027-2",
      activeSemesterName: "2027/2028 · Sem 2 Open for Booking",
      semesterStartsOn: "2026-09-01",
      semesterEndsOn: "2027-01-31",
      bedHoldHours: 48,
      minCheckinPercent: 50,
      visitingHoursStart: "08:00",
      visitingHoursEnd: "20:00",
      allowMinorsWithGuardian: true,
      policyVersion: "v1.0",
      allocationMode: "manager_assigns",
      defaultQuoteNote:
        "Use your Quote # as payment reference on your bank transfer or branch deposit, then upload your payment proof on the student portal.",
      quoteBankDetails: {
        bankName: "",
        accountName: "",
        accountNumber: "",
        branch: "",
        extraNote: "",
      },
      autoSendQuote: false,
    };

    const live = isLiveMode();
    const shouldSeed = options?.seedMockData ?? !live;
    this.persistEnabled = options?.persistLocal ?? !live;

    if (this.persistEnabled) {
      const snap = loadLocalStoreSnapshot();
      if (snap) {
        this.hydrateFromSnapshot(snap);
        return;
      }
    }

    if (shouldSeed) {
      this.seedInitialData();
      if (this.persistEnabled) {
        this.persistLocal();
      }
    } else {
      // Live mode fallback never seeds mock users, students, bookings, payments, visitors, or laundry
      this.seedCatalogOnly();
    }
  }

  private seedCatalogOnly(): void {
    for (const r of TEWU_ROOMS) {
      const roomId = `room-${r.roomNumber}`;
      this.rooms.push({
        id: roomId,
        roomNumber: r.roomNumber,
        floor: r.floor,
        floorOrder: r.floorOrder,
        categorySlug: r.categorySlug,
        capacity: r.capacity,
        condition: "good",
        status: "available",
      });
      for (let b = 1; b <= r.capacity; b += 1) {
        this.beds.push({
          id: `bed-${r.roomNumber}-${b}`,
          roomId,
          roomNumber: r.roomNumber,
          bedNumber: `Bed ${b}`,
          status: "available",
        });
      }
    }
  }

  private hydrateFromSnapshot(snap: NonNullable<ReturnType<typeof loadLocalStoreSnapshot>>): void {
    this.seq = snap.seq;
    this.users = snap.users as UserRecord[];
    this.students = snap.students as StudentRecord[];
    this.rooms = snap.rooms as RoomRecord[];
    this.beds = snap.beds as BedRecord[];
    this.bookings = snap.bookings as BookingRecord[];
    this.allocations = snap.allocations as AllocationRecord[];
    this.invoices = snap.invoices as InvoiceRecord[];
    this.payments = snap.payments as PaymentRecord[];
    this.receipts = snap.receipts as ReceiptRecord[];
    this.refunds = snap.refunds as RefundRecord[];
    this.expenses = snap.expenses as ExpenseRecord[];
    this.laundryRequests = snap.laundryRequests as LaundryRequestRecord[];
    this.maintenanceRequests = snap.maintenanceRequests as MaintenanceRecord[];
    this.visitors = snap.visitors as VisitorRecord[];
    this.visitorPasses = snap.visitorPasses as VisitorPassRecord[];
    this.inspections = snap.inspections as InspectionRecord[];
    this.incidents = snap.incidents as IncidentRecord[];
    this.consents = snap.consents as ConsentRecord[];
    this.dataRequests = snap.dataRequests as DataRequestRecord[];
    this.documents = snap.documents as StudentDocumentRecord[];
    this.announcements = snap.announcements as AnnouncementRecord[];
    this.notifications = snap.notifications as NotificationRecord[];
    this.notificationPrefs = new Map(snap.notificationPrefs as [string, NotificationPrefs][]);
    this.complaints = snap.complaints as ComplaintRecord[];
    this.auditLogs = snap.auditLogs as AuditLogRecord[];
    this.categoryPriceOverrides = new Map(snap.categoryPriceOverrides as [RoomCategorySlug, number][]);
    this.settings = snap.settings as SystemSettings;
  }

  persistLocal(): void {
    if (!this.persistEnabled) return;
    saveLocalStoreSnapshot({
      version: 2,
      savedAt: new Date().toISOString(),
      seq: this.seq,
      users: this.users,
      students: this.students,
      rooms: this.rooms,
      beds: this.beds,
      bookings: this.bookings,
      allocations: this.allocations,
      invoices: this.invoices,
      payments: this.payments,
      receipts: this.receipts,
      refunds: this.refunds,
      expenses: this.expenses,
      laundryRequests: this.laundryRequests,
      maintenanceRequests: this.maintenanceRequests,
      visitors: this.visitors,
      visitorPasses: this.visitorPasses,
      inspections: this.inspections,
      incidents: this.incidents,
      consents: this.consents,
      dataRequests: this.dataRequests,
      documents: this.documents,
      announcements: this.announcements,
      notifications: this.notifications,
      notificationPrefs: Array.from(this.notificationPrefs.entries()),
      complaints: this.complaints,
      auditLogs: this.auditLogs,
      categoryPriceOverrides: Array.from(this.categoryPriceOverrides.entries()),
      settings: this.settings,
    });
  }

  private nextSeq(prefix: string): string {
    this.seq += 1;
    return `${prefix}-2026-${String(this.seq).padStart(6, "0")}`;
  }

  private logAudit(
    actorId: string,
    actorRole: RoleName | "system",
    action: string,
    objectType: string,
    objectId: string,
    summary: string
  ): void {
    this.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action,
      objectType,
      objectId,
      summary,
      createdAt: new Date().toISOString(),
    });
    // Persist every mutation automatically to the isolated local JSON store on localhost
    this.persistLocal();
  }

  private seedInitialData(): void {
    // 1. Seed all 79 rooms & 150 beds from TEWU ROOMS.xlsx
    for (const r of TEWU_ROOMS) {
      const roomId = `room-${r.roomNumber}`;
      this.rooms.push({
        id: roomId,
        roomNumber: r.roomNumber,
        floor: r.floor,
        floorOrder: r.floorOrder,
        categorySlug: r.categorySlug,
        capacity: r.capacity,
        condition: r.roomNumber === "047" ? "needs_repair" : "good",
        status: r.roomNumber === "047" ? "maintenance" : "available",
      });
      for (let b = 1; b <= r.capacity; b += 1) {
        this.beds.push({
          id: `bed-${r.roomNumber}-${b}`,
          roomId,
          roomNumber: r.roomNumber,
          bedNumber: `Bed ${b}`,
          status: r.roomNumber === "047" ? "maintenance" : "available",
        });
      }
    }

    // 2. Seed 6 role accounts + 5 demo students
    // No hardcoded demo password in source. For local in-memory seeding only:
    // set DEMO_SEED_PASSWORD in local env if you need deterministic demo logins.
    const seedPwd = process.env.DEMO_SEED_PASSWORD?.trim() || crypto.randomBytes(24).toString("hex");
    const defaultPwd = hashPassword(seedPwd);
    const staffUsers: Omit<UserRecord, "passwordHash" | "createdAt">[] = [
      {
        id: "usr-manager-1",
        email: "manager@tewuhospitality.gh",
        phone: "0244100001",
        name: "Abena Mensah",
        role: "manager",
        mfaEnabled: true,
        status: "active",
      },
      {
        id: "usr-manager-2",
        email: "finance@tewuhospitality.gh",
        phone: "0244100002",
        name: "Kojo Boateng",
        role: "manager",
        mfaEnabled: true,
        status: "active",
      },
      {
        id: "usr-owner-1",
        email: "owner@tewuhospitality.gh",
        phone: "0244100003",
        name: "Dr. Kwame Osei",
        role: "owner",
        mfaEnabled: true,
        status: "active",
      },
      {
        id: "usr-porter-1",
        email: "porter@tewuhospitality.gh",
        phone: "0244100004",
        name: "Samuel Tetteh",
        role: "porter",
        mfaEnabled: true,
        status: "active",
      },
      {
        id: "usr-laundry-1",
        email: "laundry@tewuhospitality.gh",
        phone: "0244100005",
        name: "Gifty Adjei",
        role: "laundry_staff",
        mfaEnabled: true,
        status: "active",
      },
      {
        id: "usr-admin-1",
        email: "admin@tewuhospitality.gh",
        phone: "0244100006",
        name: "Daniel Agyeman",
        role: "super_admin",
        mfaEnabled: true,
        status: "active",
      },
    ];

    for (const u of staffUsers) {
      this.users.push({ ...u, passwordHash: defaultPwd, createdAt: "2026-08-01T08:00:00Z" });
    }

    const seededStudents: {
      userId: string;
      studentId: string;
      email: string;
      phone: string;
      name: string;
      gender: StudentGender;
      instId: string;
      programme: string;
      level: string;
      studentNo: string;
      dob: string;
      guardianName?: string;
      guardianPhone?: string;
    }[] = [
      {
        userId: "usr-stu-1",
        studentId: "stu-1",
        email: "ama.asante@ug.edu.gh",
        phone: "0551002001",
        name: "Ama Asante",
        gender: "female",
        instId: "inst-ug",
        programme: "BSc Computer Science",
        level: "Level 300",
        studentNo: "UG10928411",
        dob: "2004-05-14",
      },
      {
        userId: "usr-stu-2",
        studentId: "stu-2",
        email: "kwesi.appiah@upsa.edu.gh",
        phone: "0551002002",
        name: "Kwesi Appiah",
        gender: "male",
        instId: "inst-upsa",
        programme: "BBA Accounting",
        level: "Level 200",
        studentNo: "UPSA204491",
        dob: "2005-09-22",
      },
      {
        userId: "usr-stu-3",
        studentId: "stu-3",
        email: "efua.quaye@gimpa.edu.gh",
        phone: "0551002003",
        name: "Efua Quaye",
        gender: "female",
        instId: "inst-gimpa",
        programme: "LLB Law",
        level: "Level 400",
        studentNo: "GIMPA88310",
        dob: "2003-11-03",
      },
      {
        userId: "usr-stu-4",
        studentId: "stu-4",
        email: "yaw.owusu@gctu.edu.gh",
        phone: "0551002004",
        name: "Yaw Owusu",
        gender: "male",
        instId: "inst-gctu",
        programme: "BSc Software Engineering",
        level: "Level 100",
        studentNo: "GCTU260114",
        dob: "2008-03-19",
        guardianName: "Mr. Samuel Owusu",
        guardianPhone: "0244778899",
      },
      {
        userId: "usr-stu-5",
        studentId: "stu-5",
        email: "akua.baffour@ug.edu.gh",
        phone: "0551002005",
        name: "Akua Baffour",
        gender: "female",
        instId: "inst-ug",
        programme: "BA Economics",
        level: "Level 200",
        studentNo: "UG10984420",
        dob: "2005-01-29",
      },
    ];

    for (const s of seededStudents) {
      const inst = INSTITUTIONS.find((i) => i.id === s.instId)!;
      this.users.push({
        id: s.userId,
        email: s.email,
        phone: s.phone,
        name: s.name,
        role: "student",
        passwordHash: defaultPwd,
        mfaEnabled: false,
        status: "active",
        createdAt: "2026-08-15T09:00:00Z",
      });
      this.students.push({
        id: s.studentId,
        userId: s.userId,
        fullName: s.name,
        gender: s.gender,
        institutionId: inst.id,
        institutionName: inst.name,
        programme: s.programme,
        level: s.level,
        studentNumber: s.studentNo,
        dateOfBirth: s.dob,
        isMinor: this.computeIsMinor(s.dob),
        emergencyContactName: `Mr. ${s.name.split(" ")[1]}`,
        emergencyContactPhone: "0209998877",
        nextOfKin: `Mrs. ${s.name.split(" ")[1]}`,
        guardianName: s.guardianName,
        guardianPhone: s.guardianPhone,
        documentsVerified: s.studentId !== "stu-4",
        documentsUploaded: ["Ghana Card", "Admission Letter"],
      });
      this.consents.push(
        {
          id: crypto.randomUUID(),
          userId: s.userId,
          documentType: "terms",
          version: "v1.0",
          accepted: true,
          acceptedAt: "2026-08-15T09:01:00Z",
        },
        {
          id: crypto.randomUUID(),
          userId: s.userId,
          documentType: "privacy",
          version: "v1.0",
          accepted: true,
          acceptedAt: "2026-08-15T09:01:00Z",
        }
      );
    }

    // 3. Seed realistic bookings, allocations, invoices, payments, receipts
    // Student 1 (Ama Asante): Active Checked-in, Room 034 Bed 1 (1 in 1 with Kitchen, GH₵ 17,000), fully paid + approved + receipt
    this.bookings.push({
      id: "bk-1",
      bookingNo: "BK-2026-000101",
      studentId: "stu-1",
      semesterId: this.settings.activeSemesterId,
      categorySlug: "1-in-1-standard-kitchen",
      status: "active",
      preferences: { floorPreference: "3rd Floor" },
      priceSnapshotPesewas: 1_700_000,
      submittedAt: "2026-08-16T10:00:00Z",
      decidedBy: "usr-manager-1",
      decidedAt: "2026-08-16T14:00:00Z",
    });
    this.allocations.push({
      id: "alloc-1",
      bookingId: "bk-1",
      studentId: "stu-1",
      bedId: "bed-034-1",
      roomId: "room-034",
      roomNumber: "034",
      bedNumber: "Bed 1",
      semesterId: this.settings.activeSemesterId,
      startsOn: this.settings.semesterStartsOn,
      endsOn: this.settings.semesterEndsOn,
      status: "active",
      checkedInAt: "2026-09-02T11:30:00Z",
      checkinKeysIssued: true,
      checkinNotes: "Room clean, AC remote and 2 keys handed over.",
    });
    this.invoices.push({
      id: "inv-1",
      invoiceNo: "INV-2026-000101",
      bookingId: "bk-1",
      studentId: "stu-1",
      semesterId: this.settings.activeSemesterId,
      issuedAt: "2026-08-16T14:00:00Z",
      dueAt: "2026-09-01T23:59:59Z",
      lines: [
        {
          id: "il-1",
          invoiceId: "inv-1",
          kind: "accommodation",
          description: "1 in 1 Standard with Kitchen — 2026/2027 Semester 1",
          amountPesewas: 1_700_000,
          createdBy: "usr-manager-1",
          createdAt: "2026-08-16T14:00:00Z",
        },
      ],
    });
    this.payments.push({
      id: "pay-1",
      invoiceId: "inv-1",
      studentId: "stu-1",
      amountPesewas: 1_700_000,
      method: "bank_transfer",
      channel: "offline",
      gatewayStatus: "not_applicable",
      proofReference: "GCB-TRF-20260816-8841",
      decision: "approved",
      recordedBy: "usr-stu-1",
      decidedBy: "usr-manager-1",
      decidedAt: "2026-08-17T09:15:00Z",
      decisionNote: "Matched bank statement credit line #14",
      createdAt: "2026-08-16T16:45:00Z",
    });
    this.receipts.push({
      id: "rec-1",
      receiptNo: "TW-2026-000101",
      paymentId: "pay-1",
      publicCode: "TEWU-VRF-8841A",
      studentName: "Ama Asante",
      amountPesewas: 1_700_000,
      issuedAt: "2026-08-17T09:15:00Z",
    });

    // Student 2 (Kwesi Appiah): Confirmed allocation Room 014 Bed 1 (2 in 1 Standard, GH₵ 10,000), partial approved + pending MoMo payment (30h old -> amber badge)
    this.bookings.push({
      id: "bk-2",
      bookingNo: "BK-2026-000102",
      studentId: "stu-2",
      semesterId: this.settings.activeSemesterId,
      categorySlug: "2-in-1-standard",
      status: "confirmed",
      preferences: { floorPreference: "1st Floor" },
      priceSnapshotPesewas: 1_000_000,
      submittedAt: "2026-08-18T12:00:00Z",
      decidedBy: "usr-manager-1",
      decidedAt: "2026-08-18T15:00:00Z",
    });
    this.allocations.push({
      id: "alloc-2",
      bookingId: "bk-2",
      studentId: "stu-2",
      bedId: "bed-014-1",
      roomId: "room-014",
      roomNumber: "014",
      bedNumber: "Bed 1",
      semesterId: this.settings.activeSemesterId,
      startsOn: this.settings.semesterStartsOn,
      endsOn: this.settings.semesterEndsOn,
      status: "confirmed",
    });
    this.invoices.push({
      id: "inv-2",
      invoiceNo: "INV-2026-000102",
      bookingId: "bk-2",
      studentId: "stu-2",
      semesterId: this.settings.activeSemesterId,
      issuedAt: "2026-08-18T15:00:00Z",
      dueAt: "2026-09-05T23:59:59Z",
      lines: [
        {
          id: "il-2",
          invoiceId: "inv-2",
          kind: "accommodation",
          description: "2 in 1 Standard — 2026/2027 Semester 1",
          amountPesewas: 1_000_000,
          createdBy: "usr-manager-1",
          createdAt: "2026-08-18T15:00:00Z",
        },
      ],
    });
    this.payments.push(
      {
        id: "pay-2",
        invoiceId: "inv-2",
        studentId: "stu-2",
        amountPesewas: 600_000,
        method: "bank_transfer",
        channel: "offline",
        gatewayStatus: "not_applicable",
        proofReference: "GCB-SLIP-20260819-8842",
        decision: "approved",
        recordedBy: "usr-stu-2",
        decidedBy: "usr-manager-1",
        decidedAt: "2026-08-19T10:00:00Z",
        decisionNote: "Initial bank deposit confirmed",
        createdAt: "2026-08-19T08:00:00Z",
      },
      {
        id: "pay-3",
        invoiceId: "inv-2",
        studentId: "stu-2",
        amountPesewas: 400_000,
        method: "bank_transfer",
        channel: "offline",
        gatewayStatus: "not_applicable",
        proofReference: "GCB-TRF-20260821-9910",
        decision: "pending",
        recordedBy: "usr-stu-2",
        createdAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
      }
    );
    this.receipts.push({
      id: "rec-2",
      receiptNo: "TW-2026-000102",
      paymentId: "pay-2",
      publicCode: "TEWU-VRF-8842B",
      studentName: "Kwesi Appiah",
      amountPesewas: 600_000,
      issuedAt: "2026-08-19T10:00:00Z",
    });

    // Student 3 (Efua Quaye): Approved with 48h bed hold on Room 053 Bed 1 (2 in 1 Big Room with Kitchen) + pending offline bank transfer (76h old -> red badge)
    this.bookings.push({
      id: "bk-3",
      bookingNo: "BK-2026-000103",
      studentId: "stu-3",
      semesterId: this.settings.activeSemesterId,
      categorySlug: "2-in-1-big-kitchen",
      status: "approved",
      preferences: { floorPreference: "4th Floor" },
      priceSnapshotPesewas: 1_700_000,
      submittedAt: "2026-08-20T09:00:00Z",
      decidedBy: "usr-manager-1",
      decidedAt: "2026-08-20T11:30:00Z",
    });
    this.allocations.push({
      id: "alloc-3",
      bookingId: "bk-3",
      studentId: "stu-3",
      bedId: "bed-053-1",
      roomId: "room-053",
      roomNumber: "053",
      bedNumber: "Bed 1",
      semesterId: this.settings.activeSemesterId,
      startsOn: this.settings.semesterStartsOn,
      endsOn: this.settings.semesterEndsOn,
      status: "held",
      holdExpiresAt: new Date(Date.now() + 28 * 3_600_000).toISOString(),
    });
    this.invoices.push({
      id: "inv-3",
      invoiceNo: "INV-2026-000103",
      bookingId: "bk-3",
      studentId: "stu-3",
      semesterId: this.settings.activeSemesterId,
      issuedAt: "2026-08-20T11:30:00Z",
      dueAt: "2026-09-10T23:59:59Z",
      lines: [
        {
          id: "il-3",
          invoiceId: "inv-3",
          kind: "accommodation",
          description: "2 in 1 Big Room with Kitchen — 2026/2027 Semester 1",
          amountPesewas: 1_700_000,
          createdBy: "usr-manager-1",
          createdAt: "2026-08-20T11:30:00Z",
        },
      ],
    });
    this.payments.push({
      id: "pay-4",
      invoiceId: "inv-3",
      studentId: "stu-3",
      amountPesewas: 1_000_000,
      method: "bank_transfer",
      channel: "offline",
      gatewayStatus: "not_applicable",
      decision: "pending",
      recordedBy: "usr-manager-2",
      proofReference: "GCB-SLIP-7729104",
      createdAt: new Date(Date.now() - 76 * 3_600_000).toISOString(),
    });

    // Student 4 (Yaw Owusu): Submitted application awaiting manager review
    this.bookings.push({
      id: "bk-4",
      bookingNo: "BK-2026-000104",
      studentId: "stu-4",
      semesterId: this.settings.activeSemesterId,
      categorySlug: "2-in-1-standard-kitchen",
      status: "submitted",
      preferences: { floorPreference: "3rd Floor", notes: "Prefer quiet wing near study area" },
      priceSnapshotPesewas: 1_500_000,
      submittedAt: new Date(Date.now() - 10 * 3_600_000).toISOString(),
    });

    // 4. Seed operations: laundry, maintenance, visitors, expenses, inspections
    this.laundryRequests.push(
      {
        id: "lau-1",
        studentId: "stu-1",
        studentName: "Ama Asante",
        roomNumber: "034",
        status: "washing",
        itemCount: 8,
        verifiedCount: 8,
        tagNo: "TW-L-041",
        notes: "Separate white shirts",
        requestedAt: new Date(Date.now() - 6 * 3_600_000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      },
      {
        id: "lau-2",
        studentId: "stu-2",
        studentName: "Kwesi Appiah",
        roomNumber: "014",
        status: "ready",
        itemCount: 5,
        verifiedCount: 5,
        tagNo: "TW-L-039",
        requestedAt: new Date(Date.now() - 24 * 3_600_000).toISOString(),
        updatedAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
      }
    );

    this.maintenanceRequests.push(
      {
        id: "mnt-1",
        roomNumber: "047",
        reportedBy: "usr-porter-1",
        reporterName: "Samuel Tetteh",
        category: "Plumbing",
        priority: "high",
        description: "Shower mixer valve leaking; room marked under maintenance until sealed.",
        status: "in_progress",
        createdAt: new Date(Date.now() - 18 * 3_600_000).toISOString(),
      },
      {
        id: "mnt-2",
        roomNumber: "034",
        reportedBy: "usr-stu-1",
        reporterName: "Ama Asante",
        category: "Electrical",
        priority: "medium",
        description: "Desk lamp socket intermittently loose.",
        status: "open",
        createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      }
    );

    this.visitors.push({
      id: "vis-1",
      visitorName: "Nana Yaw Mensah",
      visitorPhone: "0244556677",
      visitPurpose: "Parent / Family",
      idType: "Ghana Card",
      idLast4: "4829",
      tagNumber: "TAG-04",
      tagReturned: false,
      hostStudentId: "stu-1",
      hostStudentName: "Ama Asante",
      hostPhone: "0551002001",
      hostConfirmed: true,
      roomNumber: "034",
      timeIn: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      loggedBy: "usr-porter-1",
    });

    this.visitorPasses.push({
      id: "vpass-1",
      passCode: "482910",
      studentId: "stu-1",
      studentName: "Ama Asante",
      roomNumber: "034",
      visitorName: "Efua Asante",
      visitorPhone: "0248881122",
      visitPurpose: "Parent / Family",
      expectedDate: new Date().toISOString().slice(0, 10),
      status: "active",
      createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
    });

    this.expenses.push(
      {
        id: "exp-1",
        category: "Utilities (ECG & Water)",
        amountPesewas: 420_000,
        incurredOn: "2026-09-01",
        description: "Monthly hostel electricity prepaid & Ghana Water",
        recordedBy: "usr-manager-1",
        approvedBy: "usr-owner-1",
        status: "approved",
      },
      {
        id: "exp-2",
        category: "Maintenance Supplies",
        amountPesewas: 85_000,
        incurredOn: "2026-09-03",
        description: "Plumbing fittings for Room 047 repair",
        recordedBy: "usr-manager-1",
        status: "pending",
      }
    );

    this.inspections.push({
      id: "ins-1",
      roomNumber: "034",
      inspectorId: "usr-porter-1",
      inspectorName: "Samuel Tetteh",
      score: 96,
      notes: "Excellent condition on check-in inspection. Locks, AC, and lighting verified.",
      checklist: {
        cleanliness: true,
        electrical: true,
        plumbing: true,
        locks: true,
        furniture: true,
        inventory: true,
      },
      inspectedAt: "2026-09-02T11:30:00Z",
    });

    this.incidents.push(
      {
        id: "inc-1",
        category: "Curfew / Visitor",
        severity: "low",
        location: "Main Gate · Ground Floor",
        description: "Visitor remained in study corridor 15 minutes past 20:00 closing time.",
        actionTaken: "Politely escorted visitor to front desk and signed out in register.",
        status: "resolved",
        reportedBy: "usr-porter-1",
        reporterName: "Samuel Tetteh",
        createdAt: new Date(Date.now() - 18 * 3_600_000).toISOString(),
        resolvedAt: new Date(Date.now() - 17.5 * 3_600_000).toISOString(),
      },
      {
        id: "inc-2",
        category: "Safety / Health",
        severity: "medium",
        location: "3rd Floor · East Stairwell",
        description: "Emergency exit bulb flickering during evening patrol.",
        actionTaken: "Logged maintenance fault and placed temporary corridor lamp.",
        status: "open",
        reportedBy: "usr-porter-1",
        reporterName: "Samuel Tetteh",
        createdAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
      }
    );

    // 5. Seed student documents, announcements, and in-app notifications
    this.documents.push(
      {
        id: "doc-1",
        studentId: "stu-1",
        type: "national_id",
        fileName: "ama-asante-ghana-card.pdf",
        mimeType: "application/pdf",
        sizeBytes: 412_800,
        scanStatus: "clean",
        verificationStatus: "verified",
        uploadedAt: "2026-08-15T09:10:00Z",
      },
      {
        id: "doc-2",
        studentId: "stu-1",
        type: "admission_letter",
        fileName: "ug-admission-letter-2026.pdf",
        mimeType: "application/pdf",
        sizeBytes: 628_400,
        scanStatus: "clean",
        verificationStatus: "verified",
        uploadedAt: "2026-08-15T09:12:00Z",
      },
      {
        id: "doc-3",
        studentId: "stu-2",
        type: "national_id",
        fileName: "kwesi-ghana-card.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 310_200,
        scanStatus: "clean",
        verificationStatus: "verified",
        uploadedAt: "2026-08-18T11:00:00Z",
      },
      {
        id: "doc-4",
        studentId: "stu-4",
        type: "admission_letter",
        fileName: "gctu-offer-letter.pdf",
        mimeType: "application/pdf",
        sizeBytes: 515_000,
        scanStatus: "clean",
        verificationStatus: "pending",
        uploadedAt: "2026-08-22T14:20:00Z",
      }
    );

    this.announcements.push(
      {
        id: "ann-1",
        title: "2026/2027 Semester 1 Check-In & Key Handover",
        body: "Bring your official QR receipt and student ID card to the Kinshasha Avenue porter desk between 08:00 and 20:00 for room condition check and key handover.",
        audience: "All Residents",
        publishedAt: "2026-08-28T09:00:00Z",
      },
      {
        id: "ann-2",
        title: "Standby Generator Routine Maintenance Window",
        body: "Scheduled 20-minute generator servicing takes place Saturday 10:00–10:20 GMT. Fiber Wi-Fi UPS remains active throughout.",
        audience: "All Floors",
        publishedAt: "2026-09-01T08:30:00Z",
      },
      {
        id: "ann-3",
        title: "On-Site Laundry Drop-Off Hours",
        body: "Laundry drop-off and collection runs Monday to Saturday, 07:30–19:00. Log your item count in the Laundry tab before dropping off.",
        audience: "All Residents",
        publishedAt: "2026-09-03T11:00:00Z",
      }
    );

    this.notifications.push(
      {
        id: "not-1",
        userId: "usr-stu-1",
        title: "Payment Approved & Receipt Issued",
        body: "Your payment of GH₵ 17,000.00 was approved. Official receipt TW-2026-000101 is ready to print.",
        createdAt: "2026-08-17T09:15:00Z",
      },
      {
        id: "not-2",
        userId: "usr-stu-1",
        title: "Laundry Batch In Washing",
        body: "Tag TW-L-041 (8 items) is currently washing. You will be notified when ready for collection.",
        createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      },
      {
        id: "not-3",
        userId: "usr-stu-2",
        title: "Laundry Ready for Pickup",
        body: "Tag TW-L-039 (5 items) is pressed and ready for collection at the laundry desk.",
        createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
      }
    );

    this.logAudit(
      "usr-admin-1",
      "super_admin",
      "system.seeded",
      "hostel",
      "tewu-main",
      "Imported 79 rooms (150 beds, 5 categories) from TEWU ROOMS.xlsx"
    );
  }

  computeIsMinor(dobIso: string): boolean {
    const dob = new Date(dobIso);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
    return age < 18;
  }

  // ---- Derived Balances (BR-04, ADR-05) ----
  getInvoiceBalance(invoiceId: string): InvoiceBalanceSummary {
    const inv = this.invoices.find((i) => i.id === invoiceId);
    if (!inv) {
      throw new DomainError(404, "invoice.not_found", "Invoice not found");
    }
    const chargedPesewas = inv.lines.reduce((s, l) => s + l.amountPesewas, 0);
    const paidPesewas = this.payments
      .filter((p) => p.invoiceId === invoiceId && p.decision === "approved")
      .reduce((s, p) => s + p.amountPesewas, 0);
    const refundedPesewas = this.refunds
      .filter((r) => r.invoiceId === invoiceId && r.status === "approved")
      .reduce((s, r) => s + r.amountPesewas, 0);
    return {
      invoiceId,
      chargedPesewas,
      paidPesewas,
      refundedPesewas,
      balancePesewas: chargedPesewas - paidPesewas + refundedPesewas,
    };
  }

  // ---- Availability & Floor Map ----
  getBedState(bedId: string): {
    state: "free" | "held" | "occupied" | "unavailable";
    allocation?: AllocationRecord;
    student?: StudentRecord;
  } {
    const bed = this.beds.find((b) => b.id === bedId);
    if (!bed || bed.status !== "available") {
      return { state: "unavailable" };
    }
    const activeAlloc = this.allocations.find(
      (a) =>
        a.bedId === bedId &&
        a.semesterId === this.settings.activeSemesterId &&
        (a.status === "held" || a.status === "confirmed" || a.status === "active")
    );
    if (!activeAlloc) return { state: "free" };
    const student = this.students.find((s) => s.id === activeAlloc.studentId);
    if (activeAlloc.status === "held") {
      return { state: "held", allocation: activeAlloc, student };
    }
    return { state: "occupied", allocation: activeAlloc, student };
  }

  getCategoryAvailability() {
    return ROOM_CATEGORIES.map((cat) => {
      const catRooms = this.rooms.filter((r) => r.categorySlug === cat.slug);
      const roomIds = new Set(catRooms.map((r) => r.id));
      const catBeds = this.beds.filter((b) => roomIds.has(b.roomId));
      let free = 0;
      let held = 0;
      let occupied = 0;
      let unavailable = 0;
      for (const b of catBeds) {
        const s = this.getBedState(b.id).state;
        if (s === "free") free += 1;
        else if (s === "held") held += 1;
        else if (s === "occupied") occupied += 1;
        else unavailable += 1;
      }
      return {
        ...cat,
        freeBeds: free,
        heldBeds: held,
        occupiedBeds: occupied,
        unavailableBeds: unavailable,
      };
    });
  }

  // ---- Student Registration & Application (BR-01, BR-02, BR-07) ----
  registerStudent(input: {
    fullName: string;
    gender: StudentGender;
    email: string;
    phone: string;
    password: string;
    institutionId: string;
    institutionOther?: string;
    programme: string;
    level: string;
    studentNumber: string;
    dateOfBirth: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    guardianName?: string;
    guardianPhone?: string;
  }): { user: UserRecord; student: StudentRecord } {
    const emailNorm = input.email.toLowerCase();
    if (this.users.some((u) => u.email.toLowerCase() === emailNorm || u.phone === input.phone)) {
      throw new DomainError(409, "auth.account_exists", "An account with this email or phone already exists");
    }
    let resolvedInst: InstitutionOption | undefined;
    if (input.institutionId === "inst-other") {
      const customName = input.institutionOther?.trim() ?? "";
      if (customName.length < 2) {
        throw new DomainError(400, "institution.other_required", "Enter your university or institution name");
      }
      resolvedInst = { id: "inst-other", name: customName, shortName: customName.slice(0, 20) };
    } else {
      resolvedInst = INSTITUTIONS.find((i) => i.id === input.institutionId);
    }
    if (!resolvedInst) {
      throw new DomainError(400, "institution.invalid", "Selected institution is not recognized");
    }
    const inst = resolvedInst;
    const isMinor = this.computeIsMinor(input.dateOfBirth);
    if (isMinor && (!input.guardianName || !input.guardianPhone)) {
      throw new DomainError(
        400,
        "student.guardian_required",
        "Applicants under 18 must provide parent or guardian contact details"
      );
    }

    const user: UserRecord = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: emailNorm,
      phone: input.phone,
      name: input.fullName,
      role: "student",
      passwordHash: hashPassword(input.password),
      mfaEnabled: false,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    const student: StudentRecord = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      fullName: input.fullName,
      gender: input.gender,
      institutionId: inst.id,
      institutionName: inst.name,
      programme: input.programme,
      level: input.level,
      studentNumber: input.studentNumber,
      dateOfBirth: input.dateOfBirth,
      isMinor,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      nextOfKin: input.emergencyContactName,
      guardianName: input.guardianName,
      guardianPhone: input.guardianPhone,
      documentsVerified: false,
      documentsUploaded: [],
    };
    this.users.push(user);
    this.students.push(student);

    const now = new Date().toISOString();
    this.consents.push(
      { id: crypto.randomUUID(), userId: user.id, documentType: "terms", version: this.settings.policyVersion, accepted: true, acceptedAt: now },
      { id: crypto.randomUUID(), userId: user.id, documentType: "privacy", version: this.settings.policyVersion, accepted: true, acceptedAt: now }
    );
    if (isMinor) {
      this.consents.push({
        id: crypto.randomUUID(),
        userId: user.id,
        documentType: "guardian",
        version: this.settings.policyVersion,
        accepted: true,
        acceptedAt: now,
      });
    }
    this.logAudit(user.id, "student", "student.registered", "student", student.id, `Registered ${student.fullName} (${inst.shortName})`);
    return { user, student };
  }

  updateAllocationMode(
    mode: SystemSettings["allocationMode"],
    actorId: string,
    actorRole: RoleName
  ): SystemSettings {
    const prev = this.settings.allocationMode;
    this.settings.allocationMode = mode;
    this.logAudit(
      actorId,
      actorRole,
      "settings.allocation_mode_changed",
      "system_settings",
      "allocation_mode",
      `Changed allocation mode from ${prev} to ${mode}`
    );
    return this.settings;
  }

  updateBookingPeriod(
    input: { activeAcademicYear: string; activeSemesterName: string },
    actorId: string,
    actorRole: RoleName
  ): SystemSettings {
    const prev = this.settings.activeSemesterName;
    this.settings.activeAcademicYear = input.activeAcademicYear.trim();
    this.settings.activeSemesterName = input.activeSemesterName.trim();
    this.logAudit(
      actorId,
      actorRole,
      "settings.booking_period_changed",
      "system_settings",
      "booking_period",
      `Updated booking period from "${prev}" to "${this.settings.activeSemesterName}"`
    );
    return this.settings;
  }

  updateDefaultQuoteNote(
    defaultQuoteNote: string,
    actorId: string,
    actorRole: RoleName
  ): SystemSettings {
    const trimmed = defaultQuoteNote.trim();
    this.settings.defaultQuoteNote = trimmed;
    this.logAudit(
      actorId,
      actorRole,
      "settings.default_quote_note_changed",
      "system_settings",
      "default_quote_note",
      "Updated default bank payment details template for student quotes"
    );
    return this.settings;
  }

  updateQuoteSettings(
    input: {
      autoSendQuote: boolean;
      bankDetails: {
        bankName: string;
        accountName: string;
        accountNumber: string;
        branch: string;
        extraNote?: string;
      };
      renderedNote: string;
    },
    actorId: string,
    actorRole: RoleName
  ): SystemSettings {
    this.settings.autoSendQuote = input.autoSendQuote;
    this.settings.quoteBankDetails = {
      bankName: input.bankDetails.bankName.trim(),
      accountName: input.bankDetails.accountName.trim(),
      accountNumber: input.bankDetails.accountNumber.trim(),
      branch: input.bankDetails.branch.trim(),
      extraNote: input.bankDetails.extraNote?.trim() ?? "",
    };
    this.settings.defaultQuoteNote = input.renderedNote;
    this.logAudit(
      actorId,
      actorRole,
      "settings.quote_settings_changed",
      "system_settings",
      "quote_settings",
      `Updated quote bank details (auto-send: ${input.autoSendQuote ? "ON" : "OFF"})`
    );
    return this.settings;
  }

  // ---- Dynamic Room-Level Gender Lock (Mixed-Floor Safety) ----
  getRoomGender(roomId: string, semesterId = this.settings.activeSemesterId): StudentGender | "open" {
    const activeAllocs = this.allocations.filter(
      (a) =>
        a.roomId === roomId &&
        a.semesterId === semesterId &&
        (a.status === "held" || a.status === "confirmed" || a.status === "active")
    );
    for (const a of activeAllocs) {
      const stu = this.students.find((s) => s.id === a.studentId);
      if (stu?.gender) return stu.gender;
    }
    return "open";
  }

  assertRoomGenderCompatible(
    roomId: string,
    studentId: string,
    semesterId = this.settings.activeSemesterId
  ): void {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room || room.capacity <= 1) return;
    const incoming = this.students.find((s) => s.id === studentId);
    if (!incoming) {
      throw new DomainError(404, "student.not_found", "Student record not found");
    }
    const currentRoomGender = this.getRoomGender(roomId, semesterId);
    if (currentRoomGender !== "open" && currentRoomGender !== incoming.gender) {
      const occupantLabel = currentRoomGender === "female" ? "Female" : "Male";
      const incomingLabel = incoming.gender === "female" ? "Female" : "Male";
      throw new DomainError(
        409,
        "room.gender_mismatch",
        `Room ${room.roomNumber} is currently occupied by a ${occupantLabel} resident. Assign a ${incomingLabel}-compatible or open room.`
      );
    }
  }

  getAvailableRoomsForCategory(categorySlug: RoomCategorySlug, studentGender?: StudentGender) {
    return this.rooms
      .filter((r) => r.categorySlug === categorySlug && r.status === "available")
      .map((room) => {
        const roomGender = this.getRoomGender(room.id);
        const roomBeds = this.beds
          .filter((b) => b.roomId === room.id)
          .map((bed) => ({
            id: bed.id,
            bedNumber: bed.bedNumber,
            state: this.getBedState(bed.id).state,
          }));
        return {
          id: room.id,
          roomNumber: room.roomNumber,
          floor: room.floor,
          floorOrder: room.floorOrder,
          roomGender,
          freeCount: roomBeds.filter((b) => b.state === "free").length,
          beds: roomBeds,
        };
      })
      .filter((r) => {
        if (r.freeCount <= 0) return false;
        if (studentGender && r.roomGender !== "open" && r.roomGender !== studentGender) {
          return false;
        }
        return true;
      });
  }

  submitBooking(
    studentId: string,
    actorId: string,
    categorySlug: RoomCategorySlug,
    preferences: BookingRecord["preferences"],
    bedId?: string
  ): BookingRecord {
    const existing = this.bookings.find(
      (b) =>
        b.studentId === studentId &&
        b.semesterId === this.settings.activeSemesterId &&
        ["draft", "submitted", "needs_info", "approved", "confirmed", "active"].includes(b.status)
    );
    if (existing) {
      throw new DomainError(
        409,
        "booking.already_active",
        "You already have an active application for this semester"
      );
    }

    if (bedId && this.settings.allocationMode !== "student_picks") {
      throw new DomainError(
        403,
        "booking.self_pick_disabled",
        "Direct room selection is currently disabled by management; submit a category reservation instead"
      );
    }

    let pickedBed: BedRecord | undefined;
    if (bedId) {
      pickedBed = this.beds.find((b) => b.id === bedId);
      if (!pickedBed || pickedBed.status !== "available") {
        throw new DomainError(409, "bed.unavailable", "Selected bed is unavailable");
      }
      const room = this.rooms.find((r) => r.id === pickedBed!.roomId);
      if (!room || room.categorySlug !== categorySlug) {
        throw new DomainError(
          400,
          "bed.category_mismatch",
          "Selected bed does not belong to the chosen room category"
        );
      }
      const bedState = this.getBedState(pickedBed.id).state;
      if (bedState !== "free") {
        throw new DomainError(
          409,
          "bed.already_allocated",
          `Room ${pickedBed.roomNumber} ${pickedBed.bedNumber} was just taken by another student`
        );
      }
      this.assertRoomGenderCompatible(pickedBed.roomId, studentId, this.settings.activeSemesterId);
    }

    const category = getCategoryBySlug(categorySlug);
    const booking: BookingRecord = {
      id: `bk-${crypto.randomUUID().slice(0, 8)}`,
      bookingNo: this.nextSeq("BK"),
      studentId,
      semesterId: this.settings.activeSemesterId,
      categorySlug,
      status: "submitted",
      preferences,
      priceSnapshotPesewas: category.pricePesewas,
      submittedAt: new Date().toISOString(),
    };
    this.bookings.push(booking);

    if (pickedBed) {
      this.allocations.push({
        id: `alloc-${crypto.randomUUID().slice(0, 8)}`,
        bookingId: booking.id,
        studentId,
        bedId: pickedBed.id,
        roomId: pickedBed.roomId,
        roomNumber: pickedBed.roomNumber,
        bedNumber: pickedBed.bedNumber,
        semesterId: this.settings.activeSemesterId,
        startsOn: this.settings.semesterStartsOn,
        endsOn: this.settings.semesterEndsOn,
        status: "held",
        holdExpiresAt: new Date(Date.now() + this.settings.bedHoldHours * 3_600_000).toISOString(),
      });
    }

    this.consents.push({
      id: crypto.randomUUID(),
      userId: actorId,
      documentType: "house_rules",
      version: this.settings.policyVersion,
      accepted: true,
      acceptedAt: new Date().toISOString(),
    });
    this.logAudit(
      actorId,
      "student",
      "booking.submitted",
      "booking",
      booking.id,
      pickedBed
        ? `Applied for ${category.name} and placed 48h hold on Room ${pickedBed.roomNumber} ${pickedBed.bedNumber}`
        : `Reserved ${category.name} (manager will assign bed)`
    );
    return booking;
  }

  reviewBooking(
    bookingId: string,
    actorId: string,
    actorRole: RoleName,
    action: "approve" | "reject" | "needs_info",
    reason?: string,
    bedId?: string
  ): { booking: BookingRecord; invoice?: InvoiceRecord; allocation?: AllocationRecord } {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new DomainError(404, "booking.not_found", "Booking not found");
    if (!["submitted", "needs_info"].includes(booking.status)) {
      throw new DomainError(409, "booking.invalid_transition", "Booking has already been decided");
    }

    if (action === "reject" || action === "needs_info") {
      if (!reason || reason.trim().length < 3) {
        throw new DomainError(400, "booking.reason_required", "A reason is required");
      }
      booking.status = action === "reject" ? "rejected" : "needs_info";
      booking.decidedBy = actorId;
      booking.decidedAt = new Date().toISOString();
      booking.decisionReason = reason.trim();
      this.logAudit(actorId, actorRole, `booking.${action}`, "booking", booking.id, reason.trim());
      return { booking };
    }

    // Approve: freeze price snapshot onto invoice (BR-05)
    const category = getCategoryBySlug(booking.categorySlug);
    booking.status = "approved";
    booking.decidedBy = actorId;
    booking.decidedAt = new Date().toISOString();
    booking.priceSnapshotPesewas = category.pricePesewas;

    const invoice: InvoiceRecord = {
      id: `inv-${crypto.randomUUID().slice(0, 8)}`,
      invoiceNo: this.nextSeq("INV"),
      bookingId: booking.id,
      studentId: booking.studentId,
      semesterId: booking.semesterId,
      issuedAt: new Date().toISOString(),
      dueAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      lines: [
        {
          id: crypto.randomUUID(),
          invoiceId: "",
          kind: "accommodation",
          description: `${category.name} — ${this.settings.activeSemesterName}`,
          amountPesewas: category.pricePesewas,
          createdBy: actorId,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    invoice.lines[0]!.invoiceId = invoice.id;
    this.invoices.push(invoice);

    let allocation: AllocationRecord | undefined;
    if (bedId) {
      allocation = this.allocateBed(booking.id, bedId, actorId, actorRole);
    }

    this.logAudit(actorId, actorRole, "booking.approved", "booking", booking.id, `Approved ${booking.bookingNo} and generated ${invoice.invoiceNo}`);
    return { booking, invoice, allocation };
  }

  // ---- Request for Quote (RFQ) Workflow ----
  createQuoteRequest(
    studentId: string,
    actorId: string,
    categorySlug: RoomCategorySlug,
    preferences: BookingRecord["preferences"]
  ): BookingRecord {
    const existing = this.bookings.find(
      (b) =>
        b.studentId === studentId &&
        b.semesterId === this.settings.activeSemesterId &&
        [
          "draft",
          "submitted",
          "needs_info",
          "quote_requested",
          "quoted",
          "paid_confirmed",
          "approved",
          "confirmed",
          "allocated",
          "active",
        ].includes(b.status)
    );
    if (existing) {
      throw new DomainError(
        409,
        "quote.already_active",
        "You already have an active quote request or booking for this semester"
      );
    }

    const category = getCategoryBySlug(categorySlug);
    const unitPrice = this.categoryPriceOverrides.get(categorySlug) ?? category.pricePesewas;
    const bank = this.settings.quoteBankDetails;
    const bankReady = Boolean(
      bank &&
        bank.bankName.trim().length >= 2 &&
        bank.accountName.trim().length >= 2 &&
        bank.accountNumber.trim().length >= 5 &&
        bank.branch.trim().length >= 2
    );
    const shouldAutoQuote = Boolean(this.settings.autoSendQuote && bankReady && unitPrice > 0);
    const quoteNo = this.nextSeq("QT");
    const now = new Date().toISOString();
    const autoNote = shouldAutoQuote
      ? [
          "Thank you for choosing TEWU Hospitality. Please pay your quoted semester fee via bank transfer or branch deposit using the account details below:",
          "",
          `Bank: ${bank!.bankName.trim()}`,
          `Account Name: ${bank!.accountName.trim()}`,
          `Account Number: ${bank!.accountNumber.trim()}`,
          `Branch: ${bank!.branch.trim()}`,
          "",
          `Please use Quote # (${quoteNo}) as your payment reference, then upload your payment proof on your student portal for manual verification.`,
          "",
          "Once management confirms your payment, your room and bed will be assigned manually and posted to your portal.",
          ...(bank!.extraNote?.trim() ? ["", bank!.extraNote.trim()] : []),
        ].join("\n")
      : undefined;

    const booking: BookingRecord = {
      id: `bk-${crypto.randomUUID().slice(0, 8)}`,
      bookingNo: this.nextSeq("BK"),
      flowType: "quote",
      quoteNo,
      studentId,
      semesterId: this.settings.activeSemesterId,
      categorySlug,
      status: shouldAutoQuote ? "quoted" : "quote_requested",
      preferences,
      priceSnapshotPesewas: unitPrice,
      ...(shouldAutoQuote ? { quotedAmountPesewas: unitPrice, quoteNote: autoNote, quoteSentAt: now } : {}),
      submittedAt: now,
    };
    this.bookings.push(booking);

    this.consents.push({
      id: crypto.randomUUID(),
      userId: actorId,
      documentType: "house_rules",
      version: this.settings.policyVersion,
      accepted: true,
      acceptedAt: now,
    });

    this.logAudit(
      actorId,
      "student",
      "quote.requested",
      "booking",
      booking.id,
      `Requested quote ${booking.quoteNo} for ${category.name}`
    );
    if (shouldAutoQuote) {
      this.logAudit(
        "system",
        "system",
        "quote.auto_sent",
        "booking",
        booking.id,
        `Auto-sent official quote ${booking.quoteNo} (${(unitPrice / 100).toFixed(2)} GHS)`
      );
    }
    return booking;
  }

  sendQuote(
    bookingId: string,
    actorId: string,
    actorRole: RoleName,
    quotedAmountPesewas: number,
    quoteNote?: string
  ): BookingRecord {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new DomainError(404, "quote.not_found", "Quote request not found");
    if (!["quote_requested", "submitted", "needs_info", "quoted"].includes(booking.status)) {
      throw new DomainError(409, "quote.invalid_transition", "Cannot send quote for a booking in this status");
    }
    booking.status = "quoted";
    booking.flowType = "quote";
    booking.quotedAmountPesewas = quotedAmountPesewas;
    booking.priceSnapshotPesewas = quotedAmountPesewas;
    booking.quoteNote = quoteNote?.trim() || "Transfer or deposit at any branch using your Quote # as reference.";
    booking.quoteSentAt = new Date().toISOString();
    booking.decidedBy = actorId;
    booking.decidedAt = booking.quoteSentAt;
    this.logAudit(
      actorId,
      actorRole,
      "quote.sent",
      "booking",
      booking.id,
      `Sent quote ${booking.quoteNo ?? booking.bookingNo} (${(quotedAmountPesewas / 100).toFixed(2)} GHS)`
    );
    return booking;
  }

  markQuotePaid(
    bookingId: string,
    actorId: string,
    actorRole: RoleName,
    paymentReference: string,
    amountPesewas?: number
  ): BookingRecord {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new DomainError(404, "quote.not_found", "Quote request not found");
    if (!["quoted", "quote_requested", "approved", "submitted"].includes(booking.status)) {
      throw new DomainError(409, "quote.invalid_transition", "Only requested or quoted bookings can be marked paid");
    }
    const finalAmount = amountPesewas ?? booking.quotedAmountPesewas ?? booking.priceSnapshotPesewas;
    booking.status = "paid_confirmed";
    booking.quotedAmountPesewas = finalAmount;
    booking.priceSnapshotPesewas = finalAmount;
    booking.paymentReference = paymentReference.trim();
    booking.paymentVerifiedAt = new Date().toISOString();
    booking.paymentVerifiedBy = actorId;
    booking.decidedBy = actorId;
    booking.decidedAt = booking.paymentVerifiedAt;
    this.logAudit(
      actorId,
      actorRole,
      "quote.payment_confirmed",
      "booking",
      booking.id,
      `Confirmed bank payment ${booking.paymentReference} for ${booking.quoteNo ?? booking.bookingNo}`
    );
    return booking;
  }

  rejectQuote(
    bookingId: string,
    actorId: string,
    actorRole: RoleName,
    reason: string
  ): BookingRecord {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new DomainError(404, "quote.not_found", "Quote request not found");
    if (["allocated", "active", "completed"].includes(booking.status)) {
      throw new DomainError(409, "quote.invalid_transition", "Cannot reject an already allocated stay");
    }
    booking.status = "rejected";
    booking.decisionReason = reason.trim();
    booking.decidedBy = actorId;
    booking.decidedAt = new Date().toISOString();
    this.logAudit(actorId, actorRole, "quote.rejected", "booking", booking.id, reason.trim());
    return booking;
  }

  // ---- Bed Allocation with Strict Exclusion Enforcement (BR-03) ----
  allocateBed(
    bookingId: string,
    bedId: string,
    actorId: string,
    actorRole: RoleName
  ): AllocationRecord {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new DomainError(404, "booking.not_found", "Booking not found");
    if (!["approved", "confirmed", "paid_confirmed"].includes(booking.status)) {
      throw new DomainError(
        409,
        "booking.not_approved",
        "Only approved or payment-confirmed bookings can be allocated a bed"
      );
    }

    const bed = this.beds.find((b) => b.id === bedId);
    if (!bed || bed.status !== "available") {
      throw new DomainError(409, "bed.unavailable", "Selected bed is unavailable or under maintenance");
    }

    // Exclusion check 1: No overlapping active/held/confirmed allocation on the same bed
    const bedConflict = this.allocations.find(
      (a) =>
        a.bedId === bedId &&
        a.semesterId === booking.semesterId &&
        (a.status === "held" || a.status === "confirmed" || a.status === "active")
    );
    if (bedConflict) {
      throw new DomainError(
        409,
        "bed.already_allocated",
        `Room ${bed.roomNumber} ${bed.bedNumber} is already allocated or held for this semester`
      );
    }

    // Exclusion check 2: One active allocation per student per semester
    const studentConflict = this.allocations.find(
      (a) =>
        a.studentId === booking.studentId &&
        a.semesterId === booking.semesterId &&
        (a.status === "held" || a.status === "confirmed" || a.status === "active")
    );
    if (studentConflict) {
      throw new DomainError(
        409,
        "student.already_allocated",
        "This student already has an active bed allocation for this semester"
      );
    }

    // Exclusion check 3: Same-gender roommate lock for shared rooms
    this.assertRoomGenderCompatible(bed.roomId, booking.studentId, booking.semesterId);

    const isConfirmedPaid = booking.status === "paid_confirmed" || booking.status === "confirmed";
    const allocation: AllocationRecord = {
      id: `alloc-${crypto.randomUUID().slice(0, 8)}`,
      bookingId: booking.id,
      studentId: booking.studentId,
      bedId: bed.id,
      roomId: bed.roomId,
      roomNumber: bed.roomNumber,
      bedNumber: bed.bedNumber,
      semesterId: booking.semesterId,
      startsOn: this.settings.semesterStartsOn,
      endsOn: this.settings.semesterEndsOn,
      status: isConfirmedPaid ? "confirmed" : "held",
      holdExpiresAt: isConfirmedPaid
        ? undefined
        : new Date(Date.now() + this.settings.bedHoldHours * 3_600_000).toISOString(),
    };
    this.allocations.push(allocation);
    if (booking.flowType === "quote" || booking.status === "paid_confirmed") {
      booking.status = "allocated";
    }
    this.logAudit(
      actorId,
      actorRole,
      "allocation.created",
      "allocation",
      allocation.id,
      isConfirmedPaid
        ? `Confirmed Room ${bed.roomNumber} ${bed.bedNumber} after verified bank payment`
        : `Placed ${this.settings.bedHoldHours}h hold on Room ${bed.roomNumber} ${bed.bedNumber}`
    );
    return allocation;
  }

  // ---- Two-State Payments & Management Approval (BR-04) ----
  submitPayment(input: {
    invoiceId: string;
    studentId: string;
    amountPesewas: number;
    method: PaymentRecord["method"];
    channel: PaymentRecord["channel"];
    recordedBy: string;
    proofReference?: string;
    idempotencyKey: string;
  }): PaymentRecord {
    if (input.amountPesewas <= 0) {
      throw new DomainError(400, "payment.invalid_amount", "Payment amount must be positive");
    }
    const idemKey = `${input.recordedBy}:${input.idempotencyKey}`;
    const existing = this.idempotencyStore.get(idemKey);
    if (existing) return existing;

    const invoice = this.invoices.find((i) => i.id === input.invoiceId);
    if (!invoice) throw new DomainError(404, "invoice.not_found", "Invoice not found");

    const payment: PaymentRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      invoiceId: invoice.id,
      studentId: input.studentId,
      amountPesewas: input.amountPesewas,
      method: input.method,
      channel: input.channel,
      gatewayStatus: input.channel === "online" ? "confirmed" : "not_applicable",
      gatewayReference:
        input.channel === "online"
          ? `PSK-2026-${crypto.randomInt(100000, 999999)}`
          : undefined,
      decision: "pending",
      recordedBy: input.recordedBy,
      proofReference: input.proofReference,
      idempotencyKey: input.idempotencyKey,
      createdAt: new Date().toISOString(),
    };

    this.payments.unshift(payment);
    this.idempotencyStore.set(idemKey, payment);
    this.logAudit(
      input.recordedBy,
      "student",
      "payment.submitted",
      "payment",
      payment.id,
      `Submitted ${input.method} payment (${input.amountPesewas} pesewas) awaiting management approval`
    );
    return payment;
  }

  decidePayment(
    paymentId: string,
    actorId: string,
    actorRole: RoleName,
    decision: "approved" | "rejected",
    note?: string
  ): { payment: PaymentRecord; receipt?: ReceiptRecord; balance: InvoiceBalanceSummary } {
    const payment = this.payments.find((p) => p.id === paymentId);
    if (!payment) throw new DomainError(404, "payment.not_found", "Payment not found");

    // Immutability guard (payments_guard trigger)
    if (payment.decision === "approved" || payment.decision === "rejected") {
      throw new DomainError(
        409,
        "payment.already_decided",
        "This payment has already been decided; use a reversing entry or refund"
      );
    }

    // No self-approval guard (payments_no_self_approval_chk)
    if (payment.recordedBy === actorId) {
      throw new DomainError(
        403,
        "payment.self_approval_not_allowed",
        "A different authorised manager must approve a payment you recorded"
      );
    }

    // Online approval needs gateway confirmation
    if (decision === "approved" && payment.channel === "online" && payment.gatewayStatus !== "confirmed") {
      throw new DomainError(
        409,
        "payment.gateway_not_confirmed",
        "Online payments cannot be approved before gateway confirmation"
      );
    }

    // Rejection requires reason
    if (decision === "rejected" && (!note || note.trim().length < 3)) {
      throw new DomainError(400, "payment.reason_required", "Provide a reason when rejecting a payment");
    }

    payment.decision = decision;
    payment.decidedBy = actorId;
    payment.decidedAt = new Date().toISOString();
    payment.decisionNote = note?.trim();

    let receipt: ReceiptRecord | undefined;
    const balance = this.getInvoiceBalance(payment.invoiceId);

    if (decision === "approved") {
      const student = this.students.find((s) => s.id === payment.studentId);
      receipt = {
        id: `rec-${crypto.randomUUID().slice(0, 8)}`,
        receiptNo: this.nextSeq("TW"),
        paymentId: payment.id,
        publicCode: `TEWU-VRF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        studentName: student?.fullName ?? "Student",
        amountPesewas: payment.amountPesewas,
        issuedAt: payment.decidedAt,
      };
      this.receipts.unshift(receipt);

      // Convert held allocation to confirmed if minimum payment threshold reached
      const invoice = this.invoices.find((i) => i.id === payment.invoiceId);
      const minRequired = Math.floor(
        (balance.chargedPesewas * this.settings.minCheckinPercent) / 100
      );
      if (invoice && balance.paidPesewas >= minRequired) {
        const alloc = this.allocations.find(
          (a) => a.bookingId === invoice.bookingId && a.status === "held"
        );
        if (alloc) {
          alloc.status = "confirmed";
          alloc.holdExpiresAt = undefined;
        }
        const bk = this.bookings.find((b) => b.id === invoice.bookingId);
        if (bk && bk.status === "approved") {
          bk.status = "confirmed";
        }
      }
    }

    this.logAudit(
      actorId,
      actorRole,
      `payment.${decision}`,
      "payment",
      payment.id,
      `${decision} payment ${payment.id}${receipt ? ` -> receipt ${receipt.receiptNo}` : ""}`
    );

    return { payment, receipt, balance };
  }

  // ---- Check-in / Check-out (FR-C1, FR-C2) ----
  checkInAllocation(allocationId: string, actorId: string, actorRole: RoleName, notes: string): AllocationRecord {
    const alloc = this.allocations.find((a) => a.id === allocationId);
    if (!alloc) throw new DomainError(404, "allocation.not_found", "Allocation not found");
    if (alloc.status !== "confirmed") {
      throw new DomainError(
        409,
        "checkin.precondition_failed",
        "Check-in requires a confirmed allocation with minimum payment approved"
      );
    }
    alloc.status = "active";
    alloc.checkedInAt = new Date().toISOString();
    alloc.checkinKeysIssued = true;
    alloc.checkinNotes = notes;
    const bk = this.bookings.find((b) => b.id === alloc.bookingId);
    if (bk) bk.status = "active";
    this.logAudit(actorId, actorRole, "allocation.checked_in", "allocation", alloc.id, `Checked in Room ${alloc.roomNumber} ${alloc.bedNumber}`);
    return alloc;
  }

  checkOutAllocation(allocationId: string, actorId: string, actorRole: RoleName, notes: string): AllocationRecord {
    const alloc = this.allocations.find((a) => a.id === allocationId);
    if (!alloc) throw new DomainError(404, "allocation.not_found", "Allocation not found");
    if (alloc.status !== "active") {
      throw new DomainError(
        409,
        "checkout.precondition_failed",
        "Only active stays can be checked out"
      );
    }
    alloc.status = "completed";
    alloc.checkedOutAt = new Date().toISOString();
    alloc.checkoutNotes = notes;
    const bk = this.bookings.find((b) => b.id === alloc.bookingId);
    if (bk) bk.status = "completed";
    this.logAudit(
      actorId,
      actorRole,
      "allocation.checked_out",
      "allocation",
      alloc.id,
      `Checked out Room ${alloc.roomNumber} ${alloc.bedNumber}`
    );
    return alloc;
  }

  // ---- Laundry, Maintenance, Visitors, Inspections, Privacy ----
  createLaundry(studentId: string, itemCount: number, notes?: string): LaundryRequestRecord {
    const stu = this.students.find((s) => s.id === studentId);
    if (!stu) throw new DomainError(404, "student.not_found", "Student not found");
    const alloc = this.allocations.find(
      (a) => a.studentId === studentId && (a.status === "active" || a.status === "confirmed")
    );
    const req: LaundryRequestRecord = {
      id: `lau-${crypto.randomUUID().slice(0, 8)}`,
      studentId,
      studentName: stu.fullName,
      roomNumber: alloc?.roomNumber ?? "Unassigned",
      status: "requested",
      itemCount,
      notes,
      requestedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.laundryRequests.unshift(req);
    return req;
  }

  advanceLaundry(
    id: string,
    status: LaundryStatus,
    actorId: string,
    actorRole: RoleName,
    verifiedCount?: number,
    tagNo?: string
  ): LaundryRequestRecord {
    const req = this.laundryRequests.find((l) => l.id === id);
    if (!req) throw new DomainError(404, "laundry.not_found", "Laundry request not found");
    req.status = status;
    if (verifiedCount !== undefined) req.verifiedCount = verifiedCount;
    if (tagNo) req.tagNo = tagNo;
    req.updatedAt = new Date().toISOString();
    this.logAudit(actorId, actorRole, `laundry.${status}`, "laundry_request", req.id, `Updated laundry ${req.id} to ${status}`);
    return req;
  }

  createMaintenance(
    roomNumber: string,
    reportedBy: string,
    reporterName: string,
    category: string,
    priority: MaintenanceRecord["priority"],
    description: string
  ): MaintenanceRecord {
    const rec: MaintenanceRecord = {
      id: `mnt-${crypto.randomUUID().slice(0, 8)}`,
      roomNumber,
      reportedBy,
      reporterName,
      category,
      priority,
      description,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    this.maintenanceRequests.unshift(rec);
    return rec;
  }

  logVisitor(input: {
    visitorName: string;
    visitorPhone: string;
    visitPurpose: VisitPurpose;
    idType: string;
    idLast4: string;
    tagNumber?: string;
    hostStudentId: string;
    hostConfirmed: boolean;
    passCode?: string;
    afterHoursReason?: string;
    loggedBy: string;
  }): VisitorRecord {
    const host = this.students.find((s) => s.id === input.hostStudentId);
    if (!host) throw new DomainError(404, "student.not_found", "Host student not found");
    const hostUser = this.users.find((u) => u.id === host.userId);
    const alloc = this.allocations.find(
      (a) => a.studentId === host.id && (a.status === "active" || a.status === "confirmed")
    );

    if (input.passCode) {
      const pass = this.visitorPasses.find(
        (p) => p.passCode === input.passCode && p.status === "active"
      );
      if (pass) {
        pass.status = "used";
        pass.usedAt = new Date().toISOString();
      }
    }

    const rec: VisitorRecord = {
      id: `vis-${crypto.randomUUID().slice(0, 8)}`,
      visitorName: input.visitorName,
      visitorPhone: input.visitorPhone,
      visitPurpose: input.visitPurpose,
      idType: input.idType,
      idLast4: input.idLast4.slice(-4).toUpperCase(),
      tagNumber: input.tagNumber?.trim() ? input.tagNumber.trim().toUpperCase() : undefined,
      tagReturned: false,
      hostStudentId: host.id,
      hostStudentName: host.fullName,
      hostPhone: hostUser?.phone,
      hostConfirmed: input.hostConfirmed,
      passCode: input.passCode?.trim() || undefined,
      afterHoursReason: input.afterHoursReason?.trim() || undefined,
      roomNumber: alloc?.roomNumber ?? "—",
      timeIn: new Date().toISOString(),
      loggedBy: input.loggedBy,
    };
    this.visitors.unshift(rec);
    this.logAudit(
      input.loggedBy,
      "porter",
      "visitor.checked_in",
      "visitor",
      rec.id,
      `Signed in ${rec.visitorName} (${rec.visitPurpose}) for ${rec.hostStudentName} Rm ${rec.roomNumber}${rec.tagNumber ? ` · ${rec.tagNumber}` : ""}`
    );
    return rec;
  }

  checkOutVisitor(
    visitorId: string,
    actorId: string,
    actorRole: RoleName,
    tagReturned?: boolean
  ): VisitorRecord {
    const vis = this.visitors.find((v) => v.id === visitorId);
    if (!vis) throw new DomainError(404, "visitor.not_found", "Visitor record not found");
    if (vis.timeOut) return vis;
    vis.timeOut = new Date().toISOString();
    if (vis.tagNumber) {
      vis.tagReturned = tagReturned ?? true;
    }
    this.logAudit(
      actorId,
      actorRole,
      "visitor.checked_out",
      "visitor",
      vis.id,
      `Signed out visitor ${vis.visitorName} (Room ${vis.roomNumber})${vis.tagNumber ? ` · Tag ${vis.tagNumber} ${vis.tagReturned ? "returned" : "pending"}` : ""}`
    );
    return vis;
  }

  createVisitorPass(input: {
    studentId: string;
    visitorName: string;
    visitorPhone: string;
    visitPurpose: VisitPurpose;
    expectedDate: string;
  }): VisitorPassRecord {
    const stu = this.students.find((s) => s.id === input.studentId);
    if (!stu) throw new DomainError(404, "student.not_found", "Student not found");
    const alloc = this.allocations.find(
      (a) => a.studentId === stu.id && (a.status === "active" || a.status === "confirmed")
    );
    const code = String(crypto.randomInt(100000, 999999));
    const rec: VisitorPassRecord = {
      id: `vpass-${crypto.randomUUID().slice(0, 8)}`,
      passCode: code,
      studentId: stu.id,
      studentName: stu.fullName,
      roomNumber: alloc?.roomNumber ?? "—",
      visitorName: input.visitorName,
      visitorPhone: input.visitorPhone,
      visitPurpose: input.visitPurpose,
      expectedDate: input.expectedDate,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    this.visitorPasses.unshift(rec);
    return rec;
  }

  cancelVisitorPass(passId: string, studentId: string): VisitorPassRecord {
    const pass = this.visitorPasses.find((p) => p.id === passId && p.studentId === studentId);
    if (!pass) throw new DomainError(404, "visitor_pass.not_found", "Visitor pass not found");
    if (pass.status !== "active") {
      throw new DomainError(409, "visitor_pass.not_active", "Only active passes can be cancelled");
    }
    pass.status = "cancelled";
    return pass;
  }

  lookupVisitorPass(passCode: string): VisitorPassRecord {
    const clean = passCode.replace(/\D/g, "");
    const pass = this.visitorPasses.find((p) => p.passCode === clean);
    if (!pass) {
      throw new DomainError(404, "visitor_pass.not_found", "No visitor pass found for that 6-digit code");
    }
    if (pass.status !== "active") {
      throw new DomainError(
        409,
        "visitor_pass.unavailable",
        `This visitor pass is already ${pass.status}`
      );
    }
    return pass;
  }

  // ---- Manager Workflows: Documents, Maintenance, Complaints, Expenses, Refunds, Announcements ----
  verifyDocument(
    docId: string,
    decision: "verified" | "rejected",
    actorId: string,
    actorRole: RoleName,
    reason?: string
  ): StudentDocumentRecord {
    const doc = this.documents.find((d) => d.id === docId);
    if (!doc) throw new DomainError(404, "document.not_found", "Document not found");
    doc.verificationStatus = decision;
    doc.rejectionReason = decision === "rejected" ? reason : undefined;

    const stu = this.students.find((s) => s.id === doc.studentId);
    if (stu) {
      const stuDocs = this.documents.filter((d) => d.studentId === stu.id);
      stu.documentsVerified =
        stuDocs.length > 0 && stuDocs.every((d) => d.verificationStatus === "verified");
    }

    this.logAudit(
      actorId,
      actorRole,
      `document.${decision}`,
      "student_document",
      doc.id,
      `${decision === "verified" ? "Verified" : "Rejected"} ${doc.type} for ${stu?.fullName ?? doc.studentId}`
    );
    return doc;
  }

  updateMaintenanceStatus(
    ticketId: string,
    status: MaintenanceRecord["status"],
    actorId: string,
    actorRole: RoleName
  ): MaintenanceRecord {
    const ticket = this.maintenanceRequests.find((m) => m.id === ticketId);
    if (!ticket) throw new DomainError(404, "maintenance.not_found", "Maintenance ticket not found");
    ticket.status = status;
    ticket.resolvedAt = status === "resolved" || status === "closed" ? new Date().toISOString() : undefined;
    this.logAudit(
      actorId,
      actorRole,
      `maintenance.${status}`,
      "maintenance_request",
      ticket.id,
      `Updated Room ${ticket.roomNumber} (${ticket.category}) to ${status}`
    );
    return ticket;
  }

  updateComplaintStatus(
    complaintId: string,
    status: ComplaintRecord["status"],
    actorId: string,
    actorRole: RoleName
  ): ComplaintRecord {
    const cmp = this.complaints.find((c) => c.id === complaintId);
    if (!cmp) throw new DomainError(404, "complaint.not_found", "Complaint not found");
    cmp.status = status;
    this.logAudit(
      actorId,
      actorRole,
      `complaint.${status}`,
      "complaint",
      cmp.id,
      `Updated confidential complaint ${cmp.id} to ${status}`
    );
    return cmp;
  }

  recordExpense(input: {
    category: string;
    amountPesewas: number;
    incurredOn: string;
    description: string;
    recordedBy: string;
    actorRole: RoleName;
  }): ExpenseRecord {
    const rec: ExpenseRecord = {
      id: `exp-${crypto.randomUUID().slice(0, 8)}`,
      category: input.category,
      amountPesewas: input.amountPesewas,
      incurredOn: input.incurredOn,
      description: input.description,
      recordedBy: input.recordedBy,
      status: "pending",
    };
    this.expenses.unshift(rec);
    this.logAudit(
      input.recordedBy,
      input.actorRole,
      "expense.recorded",
      "expense",
      rec.id,
      `Recorded ${rec.category} expense (${rec.amountPesewas} pesewas) awaiting Owner approval`
    );
    return rec;
  }

  requestRefund(input: {
    paymentId: string;
    amountPesewas: number;
    reason: string;
    requestedBy: string;
    actorRole: RoleName;
  }): RefundRecord {
    const pay = this.payments.find((p) => p.id === input.paymentId);
    if (!pay) throw new DomainError(404, "payment.not_found", "Payment not found");
    if (pay.decision !== "approved") {
      throw new DomainError(409, "refund.not_approved_payment", "Only approved payments can be refunded");
    }
    if (input.amountPesewas > pay.amountPesewas) {
      throw new DomainError(400, "refund.exceeds_payment", "Refund amount cannot exceed original payment");
    }
    const rec: RefundRecord = {
      id: `ref-${crypto.randomUUID().slice(0, 8)}`,
      paymentId: pay.id,
      invoiceId: pay.invoiceId,
      amountPesewas: input.amountPesewas,
      reason: input.reason,
      status: "pending",
      requestedBy: input.requestedBy,
      createdAt: new Date().toISOString(),
    };
    this.refunds.unshift(rec);
    this.logAudit(
      input.requestedBy,
      input.actorRole,
      "refund.requested",
      "refund",
      rec.id,
      `Requested refund of ${rec.amountPesewas} pesewas on payment ${pay.id} (awaiting Owner approval)`
    );
    return rec;
  }

  publishAnnouncement(input: {
    title: string;
    body: string;
    audience: string;
    actorId: string;
    actorRole: RoleName;
  }): AnnouncementRecord {
    const rec: AnnouncementRecord = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      body: input.body,
      audience: input.audience,
      publishedAt: new Date().toISOString(),
    };
    this.announcements.unshift(rec);
    this.logAudit(
      input.actorId,
      input.actorRole,
      "announcement.published",
      "announcement",
      rec.id,
      `Published announcement "${rec.title}" to ${rec.audience}`
    );
    return rec;
  }

  deleteAnnouncement(announcementId: string, actorId: string, actorRole: RoleName): void {
    const idx = this.announcements.findIndex((a) => a.id === announcementId);
    if (idx === -1) throw new DomainError(404, "announcement.not_found", "Announcement not found");
    const [removed] = this.announcements.splice(idx, 1);
    this.logAudit(
      actorId,
      actorRole,
      "announcement.deleted",
      "announcement",
      announcementId,
      `Removed announcement "${removed?.title ?? announcementId}"`
    );
  }

  // ---- Owner Governance: Expense & Refund Sign-Offs, Category Rate Pricing ----
  decideExpense(
    expenseId: string,
    decision: "approved" | "rejected",
    actorId: string,
    actorRole: RoleName
  ): ExpenseRecord {
    const exp = this.expenses.find((e) => e.id === expenseId);
    if (!exp) throw new DomainError(404, "expense.not_found", "Expense record not found");
    if (exp.status !== "pending") {
      throw new DomainError(409, "expense.already_decided", "This expense has already been decided");
    }
    exp.status = decision;
    exp.approvedBy = actorId;
    this.logAudit(
      actorId,
      actorRole,
      `expense.${decision}`,
      "expense",
      exp.id,
      `Owner ${decision} ${exp.category} expense (${exp.amountPesewas} pesewas)`
    );
    return exp;
  }

  decideRefund(
    refundId: string,
    decision: "approved" | "rejected",
    actorId: string,
    actorRole: RoleName
  ): RefundRecord {
    const ref = this.refunds.find((r) => r.id === refundId);
    if (!ref) throw new DomainError(404, "refund.not_found", "Refund request not found");
    if (ref.status !== "pending") {
      throw new DomainError(409, "refund.already_decided", "This refund request has already been decided");
    }
    ref.status = decision;
    ref.approvedBy = actorId;
    ref.approvedAt = new Date().toISOString();
    this.logAudit(
      actorId,
      actorRole,
      `refund.${decision}`,
      "refund",
      ref.id,
      `Owner ${decision} refund of ${ref.amountPesewas} pesewas on payment ${ref.paymentId}`
    );
    return ref;
  }

  getCategoryPricePesewas(slug: RoomCategorySlug): number {
    return this.categoryPriceOverrides.get(slug) ?? getCategoryBySlug(slug)?.pricePesewas ?? 0;
  }

  updateCategoryRate(
    slug: RoomCategorySlug,
    pricePesewas: number,
    actorId: string,
    actorRole: RoleName
  ): { slug: RoomCategorySlug; name: string; pricePesewas: number } {
    const cat = getCategoryBySlug(slug);
    if (!cat) throw new DomainError(404, "category.not_found", "Room category not found");
    this.categoryPriceOverrides.set(slug, pricePesewas);
    this.logAudit(
      actorId,
      actorRole,
      "fees.rate_updated",
      "room_category",
      slug,
      `Updated ${cat.name} rate to ${pricePesewas} pesewas (applies to new bookings; existing snapshots preserved)`
    );
    return { slug, name: cat.name, pricePesewas };
  }

  // ---- Super Admin: Staff Provisioning, Account Governance, System Settings, Act 843 DSR ----
  createStaffUser(input: {
    name: string;
    email: string;
    phone: string;
    role: Exclude<RoleName, "student">;
    password: string;
    actorId: string;
    actorRole: RoleName;
  }): UserRecord {
    const emailNorm = input.email.trim().toLowerCase();
    if (this.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      throw new DomainError(409, "auth.email_exists", "An account with this email already exists");
    }
    const user: UserRecord = {
      id: `usr-${input.role}-${crypto.randomUUID().slice(0, 6)}`,
      email: emailNorm,
      phone: input.phone.trim(),
      name: input.name.trim(),
      role: input.role,
      passwordHash: hashPassword(input.password),
      mfaEnabled: true,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    this.users.unshift(user);
    this.logAudit(
      input.actorId,
      input.actorRole,
      "admin.user_created",
      "user",
      user.id,
      `Provisioned ${user.role} account for ${user.name} (${user.email})`
    );
    return user;
  }

  updateUserAccount(input: {
    userId: string;
    status?: "active" | "suspended";
    role?: RoleName;
    actorId: string;
    actorRole: RoleName;
  }): UserRecord {
    const user = this.users.find((u) => u.id === input.userId);
    if (!user) throw new DomainError(404, "user.not_found", "User account not found");
    if (user.id === input.actorId) {
      throw new DomainError(409, "admin.self_modify_blocked", "You cannot suspend or change your own Super Admin account");
    }
    if (input.status) user.status = input.status;
    if (input.role) user.role = input.role;
    this.logAudit(
      input.actorId,
      input.actorRole,
      "admin.user_updated",
      "user",
      user.id,
      `Updated ${user.name} (${user.role} · ${user.status})`
    );
    return user;
  }

  updateSystemSettings(
    patch: Partial<SystemSettings>,
    actorId: string,
    actorRole: RoleName
  ): SystemSettings {
    this.settings = { ...this.settings, ...patch };
    this.logAudit(
      actorId,
      actorRole,
      "admin.settings_updated",
      "system_settings",
      "global",
      `Updated system settings (${this.settings.activeSemesterName}, hold ${this.settings.bedHoldHours}h, min deposit ${this.settings.minCheckinPercent}%)`
    );
    return this.settings;
  }

  decideDataRequest(
    requestId: string,
    status: "in_review" | "completed" | "declined",
    outcomeNote: string,
    actorId: string,
    actorRole: RoleName
  ): DataRequestRecord {
    const req = this.dataRequests.find((r) => r.id === requestId);
    if (!req) throw new DomainError(404, "privacy.request_not_found", "Data subject request not found");
    req.status = status;
    req.outcomeNote = outcomeNote;
    this.logAudit(
      actorId,
      actorRole,
      `privacy.request_${status}`,
      "data_request",
      req.id,
      `Marked Act 843 ${req.requestType} request for ${req.userName} as ${status}`
    );
    return req;
  }

  // ---- Laundry Staff: Walk-In Drop-Off & Add-On Invoice Lines ----
  createWalkInLaundry(input: {
    studentId: string;
    itemCount: number;
    tagNo: string;
    notes?: string;
    actorId: string;
    actorRole: RoleName;
  }): LaundryRequestRecord {
    const stu = this.students.find((s) => s.id === input.studentId);
    if (!stu) throw new DomainError(404, "student.not_found", "Resident not found");
    const alloc = this.allocations.find(
      (a) => a.studentId === stu.id && (a.status === "active" || a.status === "confirmed")
    );
    const now = new Date().toISOString();
    const rec: LaundryRequestRecord = {
      id: `lau-${crypto.randomUUID().slice(0, 8)}`,
      studentId: stu.id,
      studentName: stu.fullName,
      roomNumber: alloc?.roomNumber ?? "Unassigned",
      status: "received",
      itemCount: input.itemCount,
      verifiedCount: input.itemCount,
      tagNo: input.tagNo.trim().toUpperCase(),
      notes: input.notes?.trim() || undefined,
      requestedAt: now,
      updatedAt: now,
    };
    this.laundryRequests.unshift(rec);
    this.logAudit(
      input.actorId,
      input.actorRole,
      "laundry.walk_in_received",
      "laundry_request",
      rec.id,
      `Walk-in drop-off received for ${stu.fullName} (Rm ${rec.roomNumber}) · ${rec.verifiedCount} items · ${rec.tagNo}`
    );
    return rec;
  }

  addLaundryInvoiceLine(input: {
    studentId: string;
    description: string;
    amountPesewas: number;
    actorId: string;
    actorRole: RoleName;
  }) {
    const stu = this.students.find((s) => s.id === input.studentId);
    if (!stu) throw new DomainError(404, "student.not_found", "Resident not found");
    const inv = this.invoices.find((i) => i.studentId === stu.id);
    if (!inv) {
      throw new DomainError(404, "invoice.not_found", "No open semester invoice found for this resident");
    }
    const line = {
      id: `ln-${crypto.randomUUID().slice(0, 8)}`,
      invoiceId: inv.id,
      kind: "laundry" as const,
      description: input.description,
      amountPesewas: input.amountPesewas,
      createdBy: input.actorId,
      createdAt: new Date().toISOString(),
    };
    inv.lines.push(line);
    this.logAudit(
      input.actorId,
      input.actorRole,
      "invoice.laundry_line_added",
      "invoice",
      inv.id,
      `Added laundry add-on "${line.description}" (${line.amountPesewas} pesewas) for ${stu.fullName}`
    );
    return { line, invoiceNo: inv.invoiceNo, studentName: stu.fullName };
  }

  logInspection(input: {
    roomNumber: string;
    inspectorId: string;
    inspectorName?: string;
    score: number;
    notes: string;
    checklist?: Record<string, boolean>;
    syncedFromOffline?: boolean;
  }): InspectionRecord {
    const rec: InspectionRecord = {
      id: `ins-${crypto.randomUUID().slice(0, 8)}`,
      roomNumber: input.roomNumber,
      inspectorId: input.inspectorId,
      inspectorName: input.inspectorName,
      score: input.score,
      notes: input.notes,
      checklist: input.checklist,
      inspectedAt: new Date().toISOString(),
      syncedFromOffline: input.syncedFromOffline,
    };
    this.inspections.unshift(rec);
    return rec;
  }

  logIncident(input: {
    category: IncidentRecord["category"];
    severity: IncidentRecord["severity"];
    location: string;
    description: string;
    actionTaken: string;
    reportedBy: string;
    reporterName: string;
  }): IncidentRecord {
    const rec: IncidentRecord = {
      id: `inc-${crypto.randomUUID().slice(0, 8)}`,
      category: input.category,
      severity: input.severity,
      location: input.location,
      description: input.description,
      actionTaken: input.actionTaken,
      status: input.severity === "critical" || input.severity === "high" ? "escalated" : "open",
      reportedBy: input.reportedBy,
      reporterName: input.reporterName,
      createdAt: new Date().toISOString(),
    };
    this.incidents.unshift(rec);
    this.logAudit(
      input.reportedBy,
      "porter",
      "incident.logged",
      "incident",
      rec.id,
      `[${rec.severity.toUpperCase()}] ${rec.category} at ${rec.location}`
    );
    return rec;
  }

  updateIncidentStatus(
    incidentId: string,
    status: IncidentStatus,
    actorId: string,
    actorRole: RoleName
  ): IncidentRecord {
    const inc = this.incidents.find((i) => i.id === incidentId);
    if (!inc) throw new DomainError(404, "incident.not_found", "Incident record not found");
    inc.status = status;
    inc.resolvedAt = status === "resolved" ? new Date().toISOString() : undefined;
    this.logAudit(actorId, actorRole, `incident.${status}`, "incident", inc.id, `Updated incident ${inc.id} to ${status}`);
    return inc;
  }

  createDataRequest(
    userId: string,
    userName: string,
    requestType: DataRequestRecord["requestType"],
    note?: string
  ): DataRequestRecord {
    if (requestType === "deletion") {
      const stu = this.students.find((s) => s.userId === userId);
      if (stu) {
        const hasActiveStay = this.allocations.some(
          (a) => a.studentId === stu.id && a.status === "active"
        );
        const hasBalance = this.invoices
          .filter((i) => i.studentId === stu.id)
          .some((i) => this.getInvoiceBalance(i.id).balancePesewas > 0);
        if (hasActiveStay || hasBalance) {
          throw new DomainError(
            409,
            "privacy.deletion_blocked",
            "Account deletion is blocked while you have an active stay or unpaid balance"
          );
        }
      }
    }
    const req: DataRequestRecord = {
      id: `dsr-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      userName,
      requestType,
      status: "open",
      dueAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
      outcomeNote: note,
      createdAt: new Date().toISOString(),
    };
    this.dataRequests.unshift(req);
    this.logAudit(userId, "student", `privacy.request_${requestType}`, "data_request", req.id, `Submitted ${requestType} request`);
    return req;
  }

  uploadStudentDocument(input: {
    studentId: string;
    userId: string;
    type: DocumentKind;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }): StudentDocumentRecord {
    const stu = this.students.find((s) => s.id === input.studentId);
    if (!stu) throw new DomainError(404, "student.not_found", "Student not found");
    const doc: StudentDocumentRecord = {
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      studentId: input.studentId,
      type: input.type,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      scanStatus: "clean",
      verificationStatus: "pending",
      uploadedAt: new Date().toISOString(),
    };
    this.documents.unshift(doc);
    if (!stu.documentsUploaded.includes(input.type)) {
      stu.documentsUploaded.push(input.type);
    }
    this.logAudit(
      input.userId,
      "student",
      "document.uploaded",
      "student_document",
      doc.id,
      `Uploaded ${input.type} (${input.fileName})`
    );
    return doc;
  }

  getNotificationPrefs(userId: string): NotificationPrefs {
    return (
      this.notificationPrefs.get(userId) ?? {
        email: true,
        sms: true,
        inApp: true,
      }
    );
  }

  updateNotificationPrefs(userId: string, prefs: NotificationPrefs): NotificationPrefs {
    this.notificationPrefs.set(userId, prefs);
    return prefs;
  }

  markNotificationRead(notificationId: string, userId: string): NotificationRecord {
    const rec = this.notifications.find((n) => n.id === notificationId && n.userId === userId);
    if (!rec) throw new DomainError(404, "notification.not_found", "Notification not found");
    rec.readAt = new Date().toISOString();
    return rec;
  }

  updateStudentProfile(
    studentId: string,
    userId: string,
    input: {
      phone: string;
      emergencyContactName: string;
      emergencyContactPhone: string;
      nextOfKin: string;
    }
  ): StudentRecord {
    const stu = this.students.find((s) => s.id === studentId && s.userId === userId);
    if (!stu) throw new DomainError(404, "student.not_found", "Student profile not found");
    const usr = this.users.find((u) => u.id === userId);
    if (usr) usr.phone = input.phone;
    stu.emergencyContactName = input.emergencyContactName;
    stu.emergencyContactPhone = input.emergencyContactPhone;
    stu.nextOfKin = input.nextOfKin;
    this.logAudit(userId, "student", "profile.updated", "student", stu.id, "Updated emergency contact & phone");
    return stu;
  }

  updateStaffProfile(
    userId: string,
    actorRole: RoleName,
    input: { name: string; phone: string; mfaEnabled?: boolean }
  ): UserRecord {
    const usr = this.users.find((u) => u.id === userId);
    if (!usr) throw new DomainError(404, "user.not_found", "User account not found");
    const phoneConflict = this.users.find((u) => u.id !== userId && u.phone === input.phone);
    if (phoneConflict) {
      throw new DomainError(409, "user.phone_in_use", "This phone number is already linked to another account");
    }
    usr.name = input.name.trim();
    usr.phone = input.phone.trim();
    if (typeof input.mfaEnabled === "boolean") {
      usr.mfaEnabled = input.mfaEnabled;
    }
    this.logAudit(
      userId,
      actorRole,
      "profile.staff_updated",
      "user",
      usr.id,
      `Updated profile contact details${typeof input.mfaEnabled === "boolean" ? ` (MFA: ${usr.mfaEnabled ? "on" : "off"})` : ""}`
    );
    return usr;
  }

  changeUserPassword(
    userId: string,
    actorRole: RoleName,
    currentPassword: string,
    newPassword: string
  ): void {
    const usr = this.users.find((u) => u.id === userId);
    if (!usr) throw new DomainError(404, "user.not_found", "User account not found");
    if (!verifyPassword(currentPassword, usr.passwordHash)) {
      throw new DomainError(400, "auth.invalid_current_password", "Current password is incorrect");
    }
    usr.passwordHash = hashPassword(newPassword);
    this.logAudit(userId, actorRole, "auth.password_changed", "user", usr.id, "Updated account password");
  }

  getRoleProfileSummary(userId: string, role: RoleName) {
    const recentActions = this.auditLogs
      .filter((a) => a.actorId === userId)
      .slice(0, 6)
      .map((a) => ({
        id: a.id,
        action: a.action,
        summary: a.summary,
        createdAt: a.createdAt,
      }));

    if (role === "porter") {
      const visitorsLogged = this.visitors.filter((v) => v.loggedBy === userId).length;
      const activeVisitors = this.visitors.filter((v) => !v.timeOut).length;
      const inspectionsLogged = this.inspections.filter((i) => i.inspectorId === userId).length;
      const incidentsLogged = this.incidents.filter((i) => i.reportedBy === userId).length;
      return {
        station: "24/7 Front Desk · Kinshasha Avenue",
        shiftPolicy: "8-hour staff session · Curfew enforcement at 20:00 GMT",
        escalationContacts: [
          { label: "Duty Hostel Manager", name: "Abena Mensah", phone: "0244100001" },
          { label: "Finance & Accounts Desk", name: "Kojo Boateng", phone: "0244100002" },
          { label: "Ghana Emergency (Police / Fire / Ambulance)", name: "National Dispatch", phone: "112" },
        ],
        metrics: [
          { label: "Visitors Signed In", value: String(visitorsLogged) },
          { label: "On Premises Now", value: String(activeVisitors) },
          { label: "Inspections Filed", value: String(inspectionsLogged) },
          { label: "Incidents Logged", value: String(incidentsLogged) },
        ],
        recentActions,
      };
    }

    if (role === "manager") {
      const paymentsDecided = this.payments.filter((p) => p.decidedBy === userId).length;
      const bookingsDecided = this.bookings.filter((b) => b.decidedBy === userId).length;
      const expensesRecorded = this.expenses.filter((e) => e.recordedBy === userId).length;
      const pendingPayments = this.payments.filter((p) => p.decision === "pending").length;
      return {
        station: "Operations & Admissions Office · Kinshasha Avenue",
        shiftPolicy: "BR-04 Separation of Duties active: cannot approve self-recorded payments",
        metrics: [
          { label: "Payments Decided", value: String(paymentsDecided) },
          { label: "Bookings Reviewed", value: String(bookingsDecided) },
          { label: "Expenses Recorded", value: String(expensesRecorded) },
          { label: "Pending Queue", value: String(pendingPayments) },
        ],
        recentActions,
      };
    }

    if (role === "owner") {
      const expensesDecided = this.expenses.filter((e) => e.approvedBy === userId).length;
      const refundsDecided = this.refunds.filter((r) => r.approvedBy === userId).length;
      const pendingApprovals =
        this.expenses.filter((e) => e.status === "pending").length +
        this.refunds.filter((r) => r.status === "pending").length;
      return {
        station: "Executive Oversight · Tewu Hospitality",
        shiftPolicy: "Final sign-off authority for expenses, refunds, and semester fee schedules",
        metrics: [
          { label: "Expenses Decided", value: String(expensesDecided) },
          { label: "Refunds Decided", value: String(refundsDecided) },
          { label: "Pending Approvals", value: String(pendingApprovals) },
          { label: "Total Rooms", value: String(this.rooms.length) },
        ],
        recentActions,
      };
    }

    if (role === "laundry_staff") {
      const processed = this.laundryRequests.filter((l) => l.status === "collected").length;
      const activeQueue = this.laundryRequests.filter((l) => l.status !== "collected").length;
      const addOnCharges = this.invoices
        .flatMap((inv) => inv.lines)
        .filter((line) => line.kind === "laundry" && line.createdBy === userId).length;
      return {
        station: "On-Site Laundry Desk · Ground Floor",
        shiftPolicy: "Scoped strictly to wash batches, bag tags, and laundry add-on billing",
        metrics: [
          { label: "Batches Handled", value: String(processed) },
          { label: "Active Wash Queue", value: String(activeQueue) },
          { label: "Add-On Charges Posted", value: String(addOnCharges) },
          { label: "Total Requests", value: String(this.laundryRequests.length) },
        ],
        recentActions,
      };
    }

    if (role === "super_admin") {
      const activeUsers = this.users.filter((u) => u.status === "active").length;
      const openDsrs = this.dataRequests.filter((d) => d.status !== "completed" && d.status !== "declined").length;
      return {
        station: "System Governance & Compliance · Act 843",
        shiftPolicy: "MFA enforced · Self-suspension guard active · Immutable audit trail",
        metrics: [
          { label: "Active Accounts", value: String(activeUsers) },
          { label: "Open Act 843 DSRs", value: String(openDsrs) },
          { label: "Audit Entries", value: String(this.auditLogs.length) },
          { label: "Allocation Mode", value: this.settings.allocationMode === "manager_assigns" ? "Manager" : "Student" },
        ],
        recentActions,
      };
    }

    return {
      station: "Resident Account",
      shiftPolicy: "Standard resident session",
      metrics: [],
      recentActions,
    };
  }

  createComplaint(
    studentId: string,
    userId: string,
    subject: string,
    description: string
  ): ComplaintRecord {
    const rec: ComplaintRecord = {
      id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
      studentId,
      subject,
      description,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    this.complaints.unshift(rec);
    this.logAudit(userId, "student", "complaint.created", "complaint", rec.id, `Logged confidential complaint: ${subject}`);
    return rec;
  }

  verifyReceiptByCode(publicCode: string): {
    valid: boolean;
    receiptNo?: string;
    amountPesewas?: number;
    issuedAt?: string;
  } {
    const rec = this.receipts.find(
      (r) => r.publicCode.toUpperCase() === publicCode.trim().toUpperCase()
    );
    if (!rec) return { valid: false };
    return {
      valid: true,
      receiptNo: rec.receiptNo,
      amountPesewas: rec.amountPesewas,
      issuedAt: rec.issuedAt,
    };
  }

  getOwnerSummary() {
    const totalBeds = this.beds.length;
    let occupiedBeds = 0;
    let heldBeds = 0;
    for (const b of this.beds) {
      const st = this.getBedState(b.id).state;
      if (st === "occupied") occupiedBeds += 1;
      if (st === "held") heldBeds += 1;
    }
    const approvedRevenuePesewas = this.payments
      .filter((p) => p.decision === "approved")
      .reduce((s, p) => s + p.amountPesewas, 0);
    const totalArrearsPesewas = this.invoices.reduce(
      (s, i) => s + Math.max(0, this.getInvoiceBalance(i.id).balancePesewas),
      0
    );
    const pendingPaymentsCount = this.payments.filter((p) => p.decision === "pending").length;
    const approvedExpensesPesewas = this.expenses
      .filter((e) => e.status === "approved")
      .reduce((s, e) => s + e.amountPesewas, 0);

    const arrearsByInstitution = INSTITUTIONS.map((inst) => {
      const stuIds = new Set(this.students.filter((s) => s.institutionId === inst.id).map((s) => s.id));
      const arrearsPesewas = this.invoices
        .filter((i) => stuIds.has(i.studentId))
        .reduce((s, i) => s + Math.max(0, this.getInvoiceBalance(i.id).balancePesewas), 0);
      return {
        institution: inst.shortName,
        students: stuIds.size,
        arrearsPesewas,
      };
    }).filter((x) => x.students > 0);

    return {
      totalRooms: this.rooms.length,
      totalBeds,
      occupiedBeds,
      heldBeds,
      occupancyPercent: Math.round((occupiedBeds / totalBeds) * 100),
      approvedRevenuePesewas,
      totalArrearsPesewas,
      pendingPaymentsCount,
      approvedExpensesPesewas,
      netSurplusPesewas: approvedRevenuePesewas - approvedExpensesPesewas,
      arrearsByInstitution,
      categoryBreakdown: this.getCategoryAvailability(),
    };
  }
}

// Singleton instance persisted across Next.js hot reloads (auto-upgrades if schema evolves)
const globalForEngine = globalThis as unknown as { __tewuEngine?: TewuEngine };
const existingEngine = globalForEngine.__tewuEngine;
export const tewuEngine: TewuEngine =
  existingEngine &&
  Array.isArray(existingEngine.incidents) &&
  Array.isArray(existingEngine.visitorPasses) &&
  typeof existingEngine.createVisitorPass === "function" &&
  typeof existingEngine.verifyDocument === "function" &&
  typeof existingEngine.decideExpense === "function" &&
  typeof existingEngine.createStaffUser === "function" &&
  typeof existingEngine.createWalkInLaundry === "function" &&
  typeof existingEngine.addLaundryInvoiceLine === "function" &&
  typeof existingEngine.getRoomGender === "function" &&
  typeof existingEngine.changeUserPassword === "function" &&
  typeof existingEngine.getRoleProfileSummary === "function" &&
  typeof existingEngine.updateBookingPeriod === "function" &&
  typeof existingEngine.updateDefaultQuoteNote === "function" &&
  typeof existingEngine.updateQuoteSettings === "function" &&
  typeof existingEngine.createQuoteRequest === "function" &&
  typeof existingEngine.markQuotePaid === "function"
    ? existingEngine
    : (globalForEngine.__tewuEngine = new TewuEngine());
