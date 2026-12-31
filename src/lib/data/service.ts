import { tewuEngine } from "@/lib/domain/engine";
import { isLiveMode } from "@/lib/runtime/env";
import {
  liveAllocateBed,
  liveChangePassword,
  liveCheckInAllocation,
  liveCheckOutAllocation,
  liveCreateQuoteRequest,
  liveCreateStaffUser,
  liveFindUserForLogin,
  liveGetAvailableRoomsForCategory,
  liveGetFloorMap,
  liveGetSettings,
  liveGetStaffProfile,
  liveGetStudentProfile,
  liveGetStudentStay,
  liveListManagerStudents,
  liveListQuotes,
  liveListUsers,
  liveMarkQuotePaid,
  liveRegisterStudent,
  liveRejectQuote,
  liveReviewBooking,
  liveSendQuote,
  liveUpdateAllocationMode,
  liveUpdateBookingPeriod,
  liveUpdateDefaultQuoteNote,
  liveUpdateQuoteSettings,
  liveUpdateStaffProfile,
  liveUpdateStudentProfile,
  liveUpdateSystemSettings,
  liveUpdateUserAccount,
  liveVerifyDocument,
  liveEndAllocation,
  liveReassignAllocation,
  liveResetSemesterBookings,
  liveListSemesters,
  liveRolloverSemester,
  liveSubmitQuotePaymentReference,
  type EnrichedQuoteView,
} from "@/lib/db/live-repo";
import { mirrorSupabaseAuthPassword } from "@/lib/db/supabase-auth";
import { verifyPasswordAsync } from "@/lib/auth/session";
import { ROOM_CATEGORIES, getCategoryBySlug, type FloorName, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import type { RoleName } from "@/lib/auth/permissions";
import { formatHumanizedQuoteMessage } from "@/lib/notifications/whatsapp";
import type { AllocationMode, QuoteBankDetails, StudentGender } from "@/lib/domain/types";
import { DomainError } from "@/lib/domain/engine";

export async function svcGetSettings(host?: string | null) {
  if (isLiveMode(host)) {
    return liveGetSettings();
  }
  return {
    activeAcademicYear: tewuEngine.settings.activeAcademicYear,
    activeSemesterName: tewuEngine.settings.activeSemesterName,
    allocationMode: tewuEngine.settings.allocationMode,
    bedHoldHours: tewuEngine.settings.bedHoldHours,
    minCheckinPercent: tewuEngine.settings.minCheckinPercent,
    visitingHoursStart: tewuEngine.settings.visitingHoursStart,
    visitingHoursEnd: tewuEngine.settings.visitingHoursEnd,
    policyVersion: tewuEngine.settings.policyVersion,
    defaultQuoteNote:
      tewuEngine.settings.defaultQuoteNote ??
      "Use your Quote # as payment reference on your bank transfer or branch deposit, then upload your payment proof on the student portal.",
    quoteBankDetails: tewuEngine.settings.quoteBankDetails ?? {
      bankName: "",
      accountName: "",
      accountNumber: "",
      branch: "",
      extraNote: "",
    },
    autoSendQuote: Boolean(tewuEngine.settings.autoSendQuote),
  };
}

export async function svcUpdateQuoteSettings(
  input: { autoSendQuote: boolean; bankDetails: QuoteBankDetails },
  actorId: string,
  actorRole: RoleName,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateQuoteSettings(input, actorId, actorRole);
  }
  const hasBank =
    input.bankDetails.bankName.trim().length >= 2 &&
    input.bankDetails.accountName.trim().length >= 2 &&
    input.bankDetails.accountNumber.trim().length >= 5 &&
    input.bankDetails.branch.trim().length >= 2;
  const renderedNote = hasBank
    ? formatHumanizedQuoteMessage(input.bankDetails)
    : "Use your Quote # as payment reference on your bank transfer or branch deposit, then upload your payment proof on the student portal.";
  const s = tewuEngine.updateQuoteSettings(
    { ...input, renderedNote },
    actorId,
    actorRole
  );
  return {
    autoSendQuote: Boolean(s.autoSendQuote),
    quoteBankDetails: s.quoteBankDetails ?? input.bankDetails,
    defaultQuoteNote: s.defaultQuoteNote ?? renderedNote,
  };
}

export async function svcUpdateDefaultQuoteNote(
  defaultQuoteNote: string,
  actorId: string,
  actorRole: RoleName,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateDefaultQuoteNote(defaultQuoteNote, actorId, actorRole);
  }
  const s = tewuEngine.updateDefaultQuoteNote(defaultQuoteNote, actorId, actorRole);
  return { defaultQuoteNote: s.defaultQuoteNote ?? defaultQuoteNote.trim() };
}

export async function svcUpdateBookingPeriod(
  input: { activeAcademicYear: string; activeSemesterName: string },
  actorId: string,
  actorRole: RoleName,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateBookingPeriod(input.activeAcademicYear, input.activeSemesterName, actorRole);
  }
  const s = tewuEngine.updateBookingPeriod(input, actorId, actorRole);
  return { activeAcademicYear: s.activeAcademicYear, activeSemesterName: s.activeSemesterName };
}

export async function svcUpdateAllocationMode(
  mode: AllocationMode,
  actorId: string,
  actorRole: RoleName,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateAllocationMode(mode, actorRole);
  }
  return tewuEngine.updateAllocationMode(mode, actorId, actorRole).allocationMode;
}

export async function svcAuthenticate(identifier: string, password: string, host?: string | null) {
  if (isLiveMode(host)) {
    const user = await liveFindUserForLogin(identifier);
    if (!user || user.status !== "active" || !(await verifyPasswordAsync(password, user.passwordHash))) {
      return null;
    }
    // Best-effort: keep the Supabase Auth mirror in sync for accounts created
    // before mirroring was enabled. Never blocks login.
    await mirrorSupabaseAuthPassword({
      id: user.id,
      email: user.email,
      phone: user.phone,
      password,
      name: user.name,
      role: user.role,
    });
    return user;
  }

  const norm = identifier.toLowerCase().trim();
  const user = tewuEngine.users.find(
    (u) => u.email.toLowerCase() === norm || u.phone === identifier.trim()
  );
  if (!user || user.status !== "active" || !(await verifyPasswordAsync(password, user.passwordHash))) {
    return null;
  }
  const student = tewuEngine.students.find((s) => s.userId === user.id);
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    role: user.role,
    status: user.status,
    passwordHash: user.passwordHash,
    studentId: student?.id,
    mfaEnabled: user.mfaEnabled,
    createdAt: user.createdAt,
  };
}

export async function svcRegisterStudent(
  input: {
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
  },
  host?: string | null
) {
  if (isLiveMode(host)) {
    const settings = await liveGetSettings();
    return liveRegisterStudent({
      ...input,
      institutionIdOrName: input.institutionId,
      policyVersion: settings.policyVersion,
    });
  }
  const { user, student } = tewuEngine.registerStudent(input);
  return { userId: user.id, studentId: student.id, email: user.email, name: user.name };
}

export async function svcChangePassword(
  userId: string,
  role: RoleName,
  currentPassword: string,
  newPassword: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveChangePassword(userId, role, currentPassword, newPassword);
  }
  tewuEngine.changeUserPassword(userId, role, currentPassword, newPassword);
}

export async function svcGetFloorMap(includePrices: boolean, host?: string | null) {
  if (isLiveMode(host)) {
    return liveGetFloorMap(includePrices);
  }

  const categoryMap = new Map(ROOM_CATEGORIES.map((c) => [c.slug, c]));
  const rooms = tewuEngine.rooms.map((room) => {
    const cat = categoryMap.get(room.categorySlug)!;
    const price = tewuEngine.categoryPriceOverrides.get(room.categorySlug) ?? cat.pricePesewas;
    const roomBeds = tewuEngine.beds
      .filter((b) => b.roomId === room.id)
      .map((bed) => {
        const state = tewuEngine.getBedState(bed.id);
        return {
          id: bed.id,
          bedNumber: bed.bedNumber,
          state: state.state,
          holdExpiresAt: state.allocation?.holdExpiresAt,
          allocationId: state.allocation?.id,
          allocationStatus: state.allocation?.status,
          occupant: state.student
            ? {
                studentId: state.student.id,
                fullName: state.student.fullName,
                gender: state.student.gender,
                institutionName: state.student.institutionName,
                studentNumber: state.student.studentNumber,
              }
            : null,
        };
      });

    return {
      id: room.id,
      roomNumber: room.roomNumber,
      floor: room.floor,
      floorOrder: room.floorOrder,
      categorySlug: room.categorySlug,
      categoryName: cat.name,
      shortLabel: cat.shortLabel,
      capacity: room.capacity,
      roomGender: tewuEngine.getRoomGender(room.id),
      ...(includePrices ? { pricePesewas: price } : {}),
      condition: room.condition,
      status: room.status,
      beds: roomBeds,
    };
  });

  const approvedBookings = !includePrices
    ? []
    : tewuEngine.bookings
        .filter((b) => b.status === "paid_confirmed" || b.status === "approved")
        .filter(
          (b) =>
            !tewuEngine.allocations.some(
              (a) =>
                a.bookingId === b.id &&
                (a.status === "held" || a.status === "confirmed" || a.status === "active")
            )
        )
        .map((b) => {
          const stu = tewuEngine.students.find((s) => s.id === b.studentId);
          return {
            bookingId: b.id,
            bookingNo: b.bookingNo,
            quoteNo: b.quoteNo,
            categorySlug: b.categorySlug,
            studentName: stu?.fullName ?? "Student",
            studentGender: stu?.gender ?? "male",
            institutionName: stu?.institutionName ?? "",
            status: b.status,
          };
        });

  return {
    semester: tewuEngine.settings.activeSemesterName,
    rooms,
    approvedBookings,
  };
}

export async function svcListQuotes(
  filterStudentId?: string,
  host?: string | null,
  options?: { limit?: number; offset?: number }
): Promise<EnrichedQuoteView[]> {
  if (isLiveMode(host)) {
    return liveListQuotes(filterStudentId, options);
  }
  const source = filterStudentId
    ? tewuEngine.bookings.filter((b) => b.studentId === filterStudentId)
    : tewuEngine.bookings;
  const limit = options?.limit ? Math.min(250, Math.max(1, Math.trunc(options.limit))) : (filterStudentId ? 50 : 200);
  const offset = options?.offset ? Math.max(0, Math.trunc(options.offset)) : 0;

  return [...source]
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .slice(offset, offset + limit)
    .map((b) => {
      const stu = tewuEngine.students.find((s) => s.id === b.studentId);
      const usr = stu ? tewuEngine.users.find((u) => u.id === stu.userId) : undefined;
      const cat = getCategoryBySlug(b.categorySlug);
      const alloc = tewuEngine.allocations.find(
        (a) => a.bookingId === b.id && ["held", "confirmed", "active"].includes(a.status)
      );
      const room = alloc ? tewuEngine.rooms.find((r) => r.id === alloc.roomId) : undefined;
      return {
        id: b.id,
        bookingNo: b.bookingNo,
        quoteNo: b.quoteNo ?? b.bookingNo,
        flowType: b.flowType ?? "direct",
        studentId: b.studentId,
        studentName: stu?.fullName ?? "Student",
        studentGender: stu?.gender ?? "male",
        studentPhone: usr?.phone ?? "",
        studentEmail: usr?.email ?? "",
        institutionName: stu?.institutionName ?? "",
        studentNumber: stu?.studentNumber ?? "",
        categorySlug: b.categorySlug,
        categoryName: cat.name,
        floorPreference: b.preferences.floorPreference ?? "any",
        notes: b.preferences.notes,
        status: b.status,
        priceSnapshotPesewas: b.priceSnapshotPesewas,
        quotedAmountPesewas: b.quotedAmountPesewas,
        quoteNote: b.quoteNote,
        quoteSentAt: b.quoteSentAt,
        paymentReference: b.paymentReference,
        paymentVerifiedAt: b.paymentVerifiedAt,
        decisionReason: b.decisionReason,
        submittedAt: b.submittedAt,
        allocation: alloc
          ? {
              allocationId: alloc.id,
              roomNumber: alloc.roomNumber,
              bedNumber: alloc.bedNumber,
              floor: room?.floor ?? "",
              status: alloc.status,
            }
          : null,
      };
    });
}

export async function svcCreateQuoteRequest(
  input: {
    studentId: string;
    userId: string;
    categorySlug: RoomCategorySlug;
    floorPreference: FloorName | "any";
    notes?: string;
  },
  host?: string | null
) {
  if (isLiveMode(host)) {
    const settings = await liveGetSettings();
    return liveCreateQuoteRequest({
      ...input,
      policyVersion: settings.policyVersion,
    });
  }
  const bk = tewuEngine.createQuoteRequest(input.studentId, input.userId, input.categorySlug, {
    floorPreference: input.floorPreference,
    notes: input.notes,
  });
  return {
    id: bk.id,
    bookingNo: bk.bookingNo,
    quoteNo: bk.quoteNo ?? bk.bookingNo,
    status: bk.status,
    priceSnapshotPesewas: bk.priceSnapshotPesewas,
    ...(bk.quotedAmountPesewas ? { quotedAmountPesewas: bk.quotedAmountPesewas } : {}),
    ...(bk.quoteNote ? { quoteNote: bk.quoteNote } : {}),
  };
}

export async function svcSendQuote(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  quotedAmountPesewas: number,
  quoteNote?: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveSendQuote(bookingId, actorId, actorRole, quotedAmountPesewas, quoteNote);
  }
  const bk = tewuEngine.sendQuote(bookingId, actorId, actorRole, quotedAmountPesewas, quoteNote);
  return { id: bk.id, status: bk.status, quotedAmountPesewas: bk.quotedAmountPesewas };
}

export async function svcMarkQuotePaid(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  paymentReference: string,
  amountPesewas?: number,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveMarkQuotePaid(bookingId, actorId, actorRole, paymentReference, amountPesewas);
  }
  const bk = tewuEngine.markQuotePaid(bookingId, actorId, actorRole, paymentReference, amountPesewas);
  return { id: bk.id, status: bk.status, paymentReference: bk.paymentReference };
}

export async function svcRejectQuote(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  reason: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveRejectQuote(bookingId, actorId, actorRole, reason);
  }
  const bk = tewuEngine.rejectQuote(bookingId, actorId, actorRole, reason);
  return { id: bk.id, status: bk.status };
}

export async function svcAllocateBed(
  bookingId: string,
  bedId: string,
  actorId: string,
  actorRole: RoleName,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveAllocateBed(bookingId, bedId, actorId, actorRole);
  }
  const alloc = tewuEngine.allocateBed(bookingId, bedId, actorId, actorRole);
  return {
    id: alloc.id,
    bookingId: alloc.bookingId,
    studentId: alloc.studentId,
    bedId: alloc.bedId,
    roomNumber: alloc.roomNumber,
    bedNumber: alloc.bedNumber,
    status: alloc.status,
  };
}

export async function svcGetStudentStay(studentId: string, host?: string | null) {
  if (isLiveMode(host)) {
    return liveGetStudentStay(studentId);
  }
  const student = tewuEngine.students.find((s) => s.id === studentId);
  if (!student) throw new DomainError(404, "student.not_found", "Student record not found.");
  const alloc = tewuEngine.allocations.find(
    (a) =>
      a.studentId === studentId &&
      a.semesterId === tewuEngine.settings.activeSemesterId &&
      ["held", "confirmed", "active"].includes(a.status)
  );
  const room = alloc ? tewuEngine.rooms.find((r) => r.id === alloc.roomId) : undefined;
  const cat = room ? getCategoryBySlug(room.categorySlug) : undefined;

  const roommates =
    room && alloc && room.capacity > 1
      ? tewuEngine.beds
          .filter((b) => b.roomId === room.id && b.id !== alloc.bedId)
          .map((bed) => {
            const st = tewuEngine.getBedState(bed.id);
            return {
              id: bed.id,
              bedNumber: bed.bedNumber,
              state: st.state,
              roommate: st.student
                ? {
                    fullName: st.student.fullName,
                    institutionName: st.student.institutionName,
                    level: st.student.level,
                  }
                : null,
            };
          })
      : [];

  return {
    student: {
      id: student.id,
      fullName: student.fullName,
      studentNumber: student.studentNumber,
      gender: student.gender,
      institutionName: student.institutionName,
      programme: student.programme,
      level: student.level,
      emergencyContactPhone: student.emergencyContactPhone,
    },
    allocation:
      alloc && room && cat
        ? {
            id: alloc.id,
            roomId: room.id,
            roomNumber: alloc.roomNumber,
            bedId: alloc.bedId,
            bedNumber: alloc.bedNumber,
            floor: room.floor,
            capacity: room.capacity,
            categorySlug: room.categorySlug,
            categoryName: cat.name,
            status: alloc.status,
            startsOn: alloc.startsOn,
            endsOn: alloc.endsOn,
            checkedInAt: alloc.checkedInAt ?? null,
          }
        : null,
    roommates,
  };
}

export async function svcGetCategoryAvailability(host?: string | null) {
  if (isLiveMode(host)) {
    const map = await liveGetFloorMap(true);
    return ROOM_CATEGORIES.map((cat) => {
      const matchingRooms = map.rooms.filter((r) => r.categorySlug === cat.slug);
      const allBeds = matchingRooms.flatMap((r) => r.beds);
      const freeBeds = allBeds.filter((b) => b.state === "free").length;
      const heldBeds = allBeds.filter((b) => b.state === "held").length;
      const occupiedBeds = allBeds.filter((b) => b.state === "occupied").length;
      const unavailableBeds = allBeds.filter((b) => b.state === "unavailable").length;
      const pricePesewas = matchingRooms[0]?.pricePesewas ?? cat.pricePesewas;
      return {
        ...cat,
        pricePesewas,
        freeBeds,
        heldBeds,
        occupiedBeds,
        unavailableBeds,
      };
    });
  }
  return tewuEngine.getCategoryAvailability();
}

export async function svcCheckInAllocation(
  allocationId: string,
  actorId: string,
  actorRole: RoleName,
  notes: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveCheckInAllocation(allocationId, actorId, actorRole, notes);
  }
  return tewuEngine.checkInAllocation(allocationId, actorId, actorRole, notes);
}

export async function svcCheckOutAllocation(
  allocationId: string,
  actorId: string,
  actorRole: RoleName,
  notes: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveCheckOutAllocation(allocationId, actorId, actorRole, notes);
  }
  return tewuEngine.checkOutAllocation(allocationId, actorId, actorRole, notes);
}

export async function svcGetAvailableRoomsForCategory(
  categorySlug: RoomCategorySlug,
  studentId?: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    let gender: StudentGender | null = null;
    if (studentId) {
      const stay = await liveGetStudentStay(studentId);
      gender = stay?.student.gender ?? null;
    }
    const settings = await liveGetSettings();
    const rooms = await liveGetAvailableRoomsForCategory(categorySlug, gender);
    return { allocationMode: settings.allocationMode, studentGender: gender, rooms };
  }

  const student = studentId
    ? tewuEngine.students.find((s) => s.id === studentId)
    : undefined;
  const rooms = tewuEngine.getAvailableRoomsForCategory(categorySlug, student?.gender);
  return {
    allocationMode: tewuEngine.settings.allocationMode,
    studentGender: student?.gender ?? null,
    rooms,
  };
}

export async function svcReviewBooking(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  action: "approve" | "reject" | "needs_info",
  reason?: string,
  bedId?: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveReviewBooking(bookingId, actorId, actorRole, action, reason, bedId);
  }
  return tewuEngine.reviewBooking(bookingId, actorId, actorRole, action, reason, bedId);
}

export async function svcListManagerStudents(
  host?: string | null,
  options?: { limit?: number; offset?: number }
) {
  if (isLiveMode(host)) {
    return liveListManagerStudents(options);
  }
  const limit = options?.limit ? Math.min(250, Math.max(1, Math.trunc(options.limit))) : 200;
  const offset = options?.offset ? Math.max(0, Math.trunc(options.offset)) : 0;
  const students = tewuEngine.students.slice(offset, offset + limit).map((s) => {
    const user = tewuEngine.users.find((u) => u.id === s.userId);
    const alloc = tewuEngine.allocations.find(
      (a) => a.studentId === s.id && (a.status === "active" || a.status === "confirmed" || a.status === "held")
    );
    const latestBk = [...tewuEngine.bookings]
      .filter((b) => b.studentId === s.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
    const invoices = tewuEngine.invoices.filter((i) => i.studentId === s.id);
    const balancePesewas = invoices.reduce(
      (sum, inv) => sum + tewuEngine.getInvoiceBalance(inv.id).balancePesewas,
      0
    );
    const docs = tewuEngine.documents.filter((d) => d.studentId === s.id);

    return {
      id: s.id,
      fullName: s.fullName,
      gender: s.gender,
      email: user?.email ?? "—",
      phone: user?.phone ?? "—",
      institutionName: s.institutionName,
      programme: s.programme,
      level: s.level,
      studentNumber: s.studentNumber,
      documentsVerified: s.documentsVerified,
      roomNumber: alloc?.roomNumber ?? "—",
      bedNumber: alloc?.bedNumber ?? "—",
      allocationStatus: alloc?.status ?? "unassigned",
      quoteStatus: latestBk?.status ?? null,
      quoteNo: latestBk?.quoteNo ?? null,
      balancePesewas,
      documents: docs,
    };
  });

  const pendingDocuments = tewuEngine.documents
    .filter((d) => d.verificationStatus === "pending")
    .map((d) => {
      const stu = tewuEngine.students.find((s) => s.id === d.studentId);
      return { ...d, studentName: stu?.fullName ?? "Student" };
    });

  return { students, pendingDocuments };
}

export async function svcVerifyDocument(
  documentId: string,
  decision: "verified" | "rejected",
  actorId: string,
  actorRole: RoleName,
  reason?: string,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveVerifyDocument(documentId, decision, actorId, actorRole, reason);
  }
  return tewuEngine.verifyDocument(documentId, decision, actorId, actorRole, reason);
}

export async function svcGetStaffProfile(userId: string, role: RoleName, host?: string | null) {
  if (isLiveMode(host)) {
    return liveGetStaffProfile(userId);
  }
  const user = tewuEngine.users.find((u) => u.id === userId);
  if (!user) return null;
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      mfaEnabled: user.mfaEnabled,
      createdAt: user.createdAt,
    },
    summary: tewuEngine.getRoleProfileSummary(user.id, role),
  };
}

export async function svcUpdateStaffProfile(
  userId: string,
  role: RoleName,
  data: { name: string; phone: string; mfaEnabled?: boolean },
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateStaffProfile(userId, role, data);
  }
  const updated = tewuEngine.updateStaffProfile(userId, role, data);
  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    role: updated.role,
    status: updated.status,
    mfaEnabled: updated.mfaEnabled,
    createdAt: updated.createdAt,
  };
}

export async function svcGetStudentProfile(userId: string, studentId?: string, host?: string | null) {
  if (isLiveMode(host)) {
    return liveGetStudentProfile(userId, studentId);
  }
  const user = tewuEngine.users.find((u) => u.id === userId);
  const student = studentId ? tewuEngine.students.find((s) => s.id === studentId) : undefined;
  const activeAlloc = student
    ? tewuEngine.allocations.find(
        (a) =>
          a.studentId === student.id &&
          a.semesterId === tewuEngine.settings.activeSemesterId &&
          (a.status === "held" || a.status === "confirmed" || a.status === "active")
      )
    : null;
  const room = activeAlloc ? tewuEngine.rooms.find((r) => r.id === activeAlloc.roomId) : null;

  return {
    userId: user?.id ?? userId,
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    status: user?.status ?? "active",
    mfaEnabled: user?.mfaEnabled ?? false,
    createdAt: user?.createdAt ?? new Date().toISOString(),
    student: student ?? null,
    stay: activeAlloc
      ? {
          roomNumber: activeAlloc.roomNumber,
          bedNumber: activeAlloc.bedNumber,
          floor: room?.floor ?? "",
          status: activeAlloc.status,
          semester: tewuEngine.settings.activeSemesterName,
        }
      : null,
  };
}

export async function svcUpdateStudentProfile(
  studentId: string,
  userId: string,
  data: {
    phone: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    nextOfKin: string;
  },
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateStudentProfile(studentId, userId, data);
  }
  return tewuEngine.updateStudentProfile(studentId, userId, data);
}

export async function svcListUsers(host?: string | null) {
  if (isLiveMode(host)) {
    return liveListUsers();
  }
  return tewuEngine.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    mfaEnabled: u.mfaEnabled,
    createdAt: u.createdAt,
  }));
}

export async function svcCreateStaffUser(
  input: {
    name: string;
    email: string;
    phone: string;
    role: Exclude<RoleName, "student">;
    password: string;
    actorId: string;
    actorRole: RoleName;
  },
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveCreateStaffUser(input);
  }
  const user = tewuEngine.createStaffUser(input);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
  };
}

export async function svcUpdateUserAccount(
  input: {
    userId: string;
    role?: RoleName;
    status?: "active" | "suspended";
    actorId: string;
    actorRole: RoleName;
  },
  host?: string | null
) {
  if (input.userId === input.actorId) {
    if (input.status === "suspended") {
      throw new DomainError(400, "admin.self_suspend_blocked", "You cannot suspend your own account.");
    }
    if (input.role && input.role !== input.actorRole) {
      throw new DomainError(400, "admin.self_role_change_blocked", "You cannot change your own role.");
    }
  }

  const users = await svcListUsers(host);
  const target = users.find((u) => u.id === input.userId);
  if (!target) {
    throw new DomainError(404, "user.not_found", "User not found.");
  }
  const demotingSuperAdmin = target.role === "super_admin" && (input.role ? input.role !== "super_admin" : false);
  const suspendingSuperAdmin = target.role === "super_admin" && input.status === "suspended";
  if (demotingSuperAdmin || suspendingSuperAdmin) {
    const otherActiveSuperAdmins = users.filter(
      (u) => u.id !== input.userId && u.role === "super_admin" && u.status === "active"
    );
    if (otherActiveSuperAdmins.length === 0) {
      throw new DomainError(409, "admin.last_super_admin", "Cannot remove or suspend the last active Super Admin.");
    }
  }

  if (isLiveMode(host)) {
    return liveUpdateUserAccount(input);
  }
  const updated = tewuEngine.updateUserAccount(input);
  return {
    id: updated.id,
    name: updated.name,
    role: updated.role,
    status: updated.status,
  };
}

export async function svcUpdateSystemSettings(
  patch: Partial<{
    activeAcademicYear: string;
    activeSemesterName: string;
    allocationMode: AllocationMode;
    bedHoldHours: number;
    minCheckinPercent: number;
    visitingHoursStart: string;
    visitingHoursEnd: string;
  }>,
  actorId: string,
  actorRole: RoleName,
  host?: string | null
) {
  if (isLiveMode(host)) {
    return liveUpdateSystemSettings(patch, actorId, actorRole);
  }
  return tewuEngine.updateSystemSettings(patch, actorId, actorRole);
}

export async function svcEndAllocation(allocationId: string, actorId: string, actorRole: RoleName, reason: string, host?: string | null) {
  if (isLiveMode(host)) {
    return liveEndAllocation(allocationId, actorId, actorRole, reason);
  }
  throw new DomainError(501, "feature.live_only", "Ending allocations is currently available in live mode only.");
}

export async function svcReassignAllocation(allocationId: string, newBedId: string, actorId: string, actorRole: RoleName, host?: string | null) {
  if (isLiveMode(host)) {
    return liveReassignAllocation(allocationId, newBedId, actorId, actorRole);
  }
  throw new DomainError(501, "feature.live_only", "Reassigning allocations is currently available in live mode only.");
}

export async function svcResetSemesterBookings(actorId: string, actorRole: RoleName, reason: string, host?: string | null) {
  if (isLiveMode(host)) {
    return liveResetSemesterBookings(actorId, actorRole, reason);
  }
  throw new DomainError(501, "feature.live_only", "Resetting semester bookings is currently available in live mode only.");
}

export async function svcSubmitQuotePaymentReference(bookingId: string, studentUserId: string, paymentReference: string, paymentProofUrl?: string, host?: string | null) {
  if (isLiveMode(host)) {
    return liveSubmitQuotePaymentReference(bookingId, studentUserId, paymentReference, paymentProofUrl);
  }
  throw new DomainError(501, "feature.live_only", "Submitting payment reference is currently available in live mode only.");
}


export async function svcListSemesters(host?: string | null) {
  if (isLiveMode(host)) return liveListSemesters();
  return [];
}

export async function svcRolloverSemester(input: { academicYearLabel: string; semesterName: string; startsOn: string; endsOn: string; applicationOpensAt: string; applicationClosesAt: string; actorId: string; actorRole: import("@/lib/auth/permissions").RoleName; closeCurrentBookings?: boolean; }, host?: string | null) {
  if (isLiveMode(host)) return liveRolloverSemester(input);
  throw new DomainError(501, "feature.live_only", "Semester rollover is available in live mode only.");
}
