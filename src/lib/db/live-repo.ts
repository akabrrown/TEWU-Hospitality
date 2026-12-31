import crypto from "node:crypto";
import { getDbPool } from "./pool";
import { mirrorSupabaseAuthUser } from "./supabase-auth";
import { hashPasswordAsync, verifyPasswordAsync } from "@/lib/auth/session";
import type { RoleName } from "@/lib/auth/permissions";
import type { RoomCategorySlug, FloorName } from "@/lib/data/tewu-rooms";
import type { AllocationMode, BookingStatus, QuoteBankDetails, StudentGender } from "@/lib/domain/types";
import { formatHumanizedQuoteMessage } from "@/lib/notifications/whatsapp";
import { DomainError } from "@/lib/domain/engine";

function requirePool() {
  const pool = getDbPool();
  if (!pool) {
    throw new DomainError(
      503,
      "db.unconfigured",
      "Database connection is not configured for live mode."
    );
  }
  return pool;
}

function mapPgError(err: unknown): never {
  if (err instanceof DomainError) throw err;
  const e = err as { code?: string; message?: string; constraint?: string };
  const msg = e?.message ?? "Database error";
  if (e?.code === "23P01") {
    throw new DomainError(409, "allocation.conflict", "This bed or student already has an active allocation for this semester.");
  }
  if (e?.code === "23505") {
    if (msg.includes("bookings_one_active")) {
      throw new DomainError(409, "quote.already_active", "You already have an active quote request or booking for this semester.");
    }
    if (msg.includes("users_email") || msg.includes("users_phone")) {
      throw new DomainError(409, "auth.account_exists", "An account with this email or phone already exists.");
    }
    throw new DomainError(409, "db.conflict", "A record with these details already exists.");
  }
  if (e?.code === "23514" && msg.includes("currently occupied by a")) {
    // Message comes from our own DB trigger (safe, user-meaningful).
    throw new DomainError(409, "room.gender_mismatch", msg);
  }
  // Never leak raw DB/schema errors to clients; log server-side for diagnosis.
  console.error("[db] query failed", { code: e?.code, constraint: e?.constraint, message: msg });
  throw new DomainError(500, "db.query_failed", "The request could not be completed. Please try again.");
}

async function getHostelAndSemester(client: { query: typeof import("pg").Pool.prototype.query }) {
  const h = await client.query<{ id: string }>(
    `SELECT id FROM hostels WHERE code = 'TEWU-MAIN' LIMIT 1`
  );
  if (!h.rows[0]) throw new DomainError(503, "db.not_seeded", "Hostel catalog not initialized.");

  const s = await client.query<{
    id: string;
    name: string;
    starts_on: Date;
    ends_on: Date;
    academic_year_label: string;
  }>(`
    SELECT s.id, s.name, s.starts_on, s.ends_on, ay.label AS academic_year_label
    FROM semesters s
    JOIN academic_years ay ON ay.id = s.academic_year_id
    WHERE ay.hostel_id = $1
    ORDER BY (s.status = 'open') DESC, s.starts_on DESC
    LIMIT 1
  `, [h.rows[0].id]);
  if (!s.rows[0]) throw new DomainError(503, "db.not_seeded", "Active semester not initialized.");

  return {
    hostelId: h.rows[0].id,
    semesterId: s.rows[0].id,
    semesterName: s.rows[0].name,
    academicYear: s.rows[0].academic_year_label,
    startsOn: s.rows[0].starts_on.toISOString().slice(0, 10),
    endsOn: s.rows[0].ends_on.toISOString().slice(0, 10),
  };
}

function nextCode(prefix: string): string {
  const yr = new Date().getUTCFullYear();
  const rand = crypto.randomInt(100000, 999999);
  return `${prefix}-${yr}-${rand}`;
}

// -----------------------------------------------------------------------------
// Settings
// -----------------------------------------------------------------------------
export const DEFAULT_QUOTE_NOTE =
  "Use your Quote # as payment reference on your bank transfer or branch deposit, then upload your payment proof on the student portal.";

export const EMPTY_BANK_DETAILS: QuoteBankDetails = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  branch: "",
  extraNote: "",
};

function hasCompleteBankDetails(d: QuoteBankDetails | undefined): d is QuoteBankDetails {
  return Boolean(
    d &&
      d.bankName.trim().length >= 2 &&
      d.accountName.trim().length >= 2 &&
      d.accountNumber.trim().length >= 5 &&
      d.branch.trim().length >= 2
  );
}

export interface LiveSettingsView {
  activeAcademicYear: string;
  activeSemesterName: string;
  allocationMode: AllocationMode;
  bedHoldHours: number;
  minCheckinPercent: number;
  visitingHoursStart: string;
  visitingHoursEnd: string;
  allowMinorsWithGuardian: boolean;
  policyVersion: string;
  defaultQuoteNote: string;
  quoteBankDetails: QuoteBankDetails;
  autoSendQuote: boolean;
}

export async function liveGetSettings(): Promise<LiveSettingsView> {
  const pool = requirePool();
  const res = await pool.query<{ key: string; value: unknown }>(
    `SELECT key, value FROM system_settings`
  );
  const map = new Map<string, unknown>();
  for (const row of res.rows) map.set(row.key, row.value);

  const str = (k: string, fallback: string) => {
    const v = map.get(k);
    return typeof v === "string" ? v : fallback;
  };
  const num = (k: string, fallback: number) => {
    const v = map.get(k);
    return typeof v === "number" ? v : Number(v ?? fallback) || fallback;
  };
  const bool = (k: string, fallback: boolean) => {
    const v = map.get(k);
    return typeof v === "boolean" ? v : fallback;
  };
  const vh = map.get("visiting_hours") as { start?: string; end?: string } | undefined;
  const rawBank = map.get("quote_bank_details") as Partial<QuoteBankDetails> | undefined;
  const quoteBankDetails: QuoteBankDetails = {
    bankName: typeof rawBank?.bankName === "string" ? rawBank.bankName : "",
    accountName: typeof rawBank?.accountName === "string" ? rawBank.accountName : "",
    accountNumber: typeof rawBank?.accountNumber === "string" ? rawBank.accountNumber : "",
    branch: typeof rawBank?.branch === "string" ? rawBank.branch : "",
    extraNote: typeof rawBank?.extraNote === "string" ? rawBank.extraNote : "",
  };
  const rawMode = str("allocation_mode", "manager_assigns");

  return {
    activeAcademicYear: str("active_academic_year", "2027/2028"),
    activeSemesterName: str("active_semester_label", "2027/2028 · Sem 2 Open for Booking"),
    allocationMode: rawMode === "student_picks" ? "student_picks" : "manager_assigns",
    bedHoldHours: num("bed_hold_hours", 48),
    minCheckinPercent: num("min_checkin_percent", 50),
    visitingHoursStart: vh?.start ?? "08:00",
    visitingHoursEnd: vh?.end ?? "20:00",
    allowMinorsWithGuardian: bool("allow_minors_with_guardian", true),
    policyVersion: str("policy_version", "v1.0"),
    defaultQuoteNote: str(
      "default_quote_note",
      hasCompleteBankDetails(quoteBankDetails)
        ? formatHumanizedQuoteMessage(quoteBankDetails)
        : DEFAULT_QUOTE_NOTE
    ),
    quoteBankDetails,
    autoSendQuote: bool("auto_send_quote", false),
  };
}

export async function liveUpdateQuoteSettings(
  input: {
    autoSendQuote: boolean;
    bankDetails: QuoteBankDetails;
  },
  actorId: string,
  actorRole: RoleName
): Promise<{
  autoSendQuote: boolean;
  quoteBankDetails: QuoteBankDetails;
  defaultQuoteNote: string;
}> {
  const pool = requirePool();
  const client = await pool.connect();
  const normalized: QuoteBankDetails = {
    bankName: input.bankDetails.bankName.trim(),
    accountName: input.bankDetails.accountName.trim(),
    accountNumber: input.bankDetails.accountNumber.trim(),
    branch: input.bankDetails.branch.trim(),
    extraNote: input.bankDetails.extraNote?.trim() ?? "",
  };
  const rendered = hasCompleteBankDetails(normalized)
    ? formatHumanizedQuoteMessage(normalized)
    : DEFAULT_QUOTE_NOTE;
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO system_settings (key, value, updated_by, updated_at)
       VALUES
         ('quote_bank_details', $1::jsonb, $4::uuid, now()),
         ('auto_send_quote', to_jsonb($2::boolean), $4::uuid, now()),
         ('default_quote_note', to_jsonb($3::text), $4::uuid, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = $4::uuid, updated_at = now()`,
      [JSON.stringify(normalized), input.autoSendQuote, rendered, actorId]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1::uuid, $2, 'settings.quote_settings_changed', 'system_settings', 'quote_settings', jsonb_build_object('autoSendQuote', $3::boolean))`,
      [actorId, actorRole, input.autoSendQuote]
    );
    await client.query("COMMIT");
    return {
      autoSendQuote: input.autoSendQuote,
      quoteBankDetails: normalized,
      defaultQuoteNote: rendered,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveUpdateDefaultQuoteNote(
  defaultQuoteNote: string,
  actorId: string,
  actorRole: RoleName
): Promise<{ defaultQuoteNote: string }> {
  const pool = requirePool();
  const client = await pool.connect();
  const cleaned = defaultQuoteNote.trim();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO system_settings (key, value, updated_by, updated_at)
       VALUES ('default_quote_note', to_jsonb($1::text), $2::uuid, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = $2::uuid, updated_at = now()`,
      [cleaned, actorId]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1::uuid, $2, 'settings.default_quote_note_changed', 'system_settings', 'default_quote_note', '{}'::jsonb)`,
      [actorId, actorRole]
    );
    await client.query("COMMIT");
    return { defaultQuoteNote: cleaned };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveUpdateBookingPeriod(
  activeAcademicYear: string,
  activeSemesterName: string,
  actorRole: string
): Promise<{ activeAcademicYear: string; activeSemesterName: string }> {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO system_settings (key, value, updated_at)
       VALUES
         ('active_academic_year', to_jsonb($1::text), now()),
         ('active_semester_label', to_jsonb($2::text), now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [activeAcademicYear.trim(), activeSemesterName.trim()]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_role, action, object_type, object_id, new_values)
       VALUES ($1, 'settings.booking_period_changed', 'system_settings', 'booking_period',
               jsonb_build_object('year', $2::text, 'label', $3::text))`,
      [actorRole, activeAcademicYear.trim(), activeSemesterName.trim()]
    );
    await client.query("COMMIT");
    return { activeAcademicYear: activeAcademicYear.trim(), activeSemesterName: activeSemesterName.trim() };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveUpdateAllocationMode(mode: AllocationMode, actorRole: string): Promise<AllocationMode> {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO system_settings (key, value, updated_at)
       VALUES ('allocation_mode', to_jsonb($1::text), now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [mode]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_role, action, object_type, object_id, new_values)
       VALUES ($1, 'settings.allocation_mode_changed', 'system_settings', 'allocation_mode', jsonb_build_object('mode', $2::text))`,
      [actorRole, mode]
    );
    await client.query("COMMIT");
    return mode;
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

// -----------------------------------------------------------------------------
// Auth & Registration
// -----------------------------------------------------------------------------
export interface LiveAuthUser {
  id: string;
  email: string;
  phone: string;
  name: string;
  role: RoleName;
  status: "active" | "suspended";
  passwordHash: string;
  studentId?: string;
  mfaEnabled: boolean;
  createdAt: string;
}

export async function liveFindUserForLogin(identifier: string): Promise<LiveAuthUser | null> {
  const pool = requirePool();
  const norm = identifier.trim().toLowerCase();
  const res = await pool.query<{
    id: string;
    email: string;
    phone: string | null;
    password_hash: string;
    status: "active" | "suspended";
    mfa_enabled: boolean;
    created_at: Date;
    role: RoleName | null;
    student_id: string | null;
    student_name: string | null;
    staff_title: string | null;
  }>(`
    SELECT
      u.id, u.email, u.phone, u.password_hash, u.status, u.mfa_enabled, u.created_at,
      r.name AS role,
      s.id AS student_id,
      s.full_name AS student_name,
      sp.job_title AS staff_title
    FROM users u
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    LEFT JOIN students s ON s.user_id = u.id
    LEFT JOIN staff_profiles sp ON sp.user_id = u.id
    WHERE lower(u.email) = $1 OR u.phone = $2
    LIMIT 1
  `, [norm, identifier.trim()]);

  const row = res.rows[0];
  if (!row || !row.role) return null;
  return {
    id: row.id,
    email: row.email,
    phone: row.phone ?? "",
    name: row.student_name ?? row.staff_title ?? row.email.split("@")[0] ?? "User",
    role: row.role,
    status: row.status,
    passwordHash: row.password_hash,
    studentId: row.student_id ?? undefined,
    mfaEnabled: row.mfa_enabled,
    createdAt: row.created_at.toISOString(),
  };
}

export async function liveRegisterStudent(input: {
  fullName: string;
  gender: StudentGender;
  email: string;
  phone: string;
  password: string;
  institutionIdOrName: string;
  institutionOther?: string;
  programme: string;
  level: string;
  studentNumber: string;
  dateOfBirth: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  guardianName?: string;
  guardianPhone?: string;
  policyVersion: string;
}): Promise<{ userId: string; studentId: string; email: string; name: string }> {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { hostelId } = await getHostelAndSemester(client);
    const emailNorm = input.email.trim().toLowerCase();

    const exists = await client.query(
      `SELECT id FROM users WHERE lower(email) = $1 OR phone = $2 LIMIT 1`,
      [emailNorm, input.phone.trim()]
    );
    if (exists.rows[0]) {
      throw new DomainError(409, "auth.account_exists", "An account with this email or phone already exists.");
    }

    const pwdHash = await hashPasswordAsync(input.password);
    const uRes = await client.query<{ id: string }>(
      `INSERT INTO users (email, phone, password_hash, status)
       VALUES ($1, $2, $3, 'active')
       RETURNING id`,
      [emailNorm, input.phone.trim(), pwdHash]
    );
    const userId = uRes.rows[0]!.id;

    const rRes = await client.query<{ id: string }>(`SELECT id FROM roles WHERE name = 'student' LIMIT 1`);
    await client.query(
      `INSERT INTO user_roles (user_id, role_id, hostel_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [userId, rRes.rows[0]!.id, hostelId]
    );

    // Match known partner institutions explicitly, or reuse/create row when "Other" is chosen
    const INSTITUTION_SHORT_MAP: Record<string, string> = {
      "inst-ug": "UG Legon",
      "inst-upsa": "UPSA",
      "inst-gimpa": "GIMPA",
      "inst-gctu": "GCTU",
      "inst-knust-acc": "KNUST-ACC",
    };

    let targetInst: { id: string } | undefined;
    if (input.institutionIdOrName === "inst-other") {
      const customName = input.institutionOther?.trim() ?? "";
      if (customName.length < 2) {
        throw new DomainError(400, "institution.other_required", "Enter your university or institution name.");
      }
      const existingCustom = await client.query<{ id: string }>(
        `SELECT id FROM institutions WHERE lower(name) = lower($1) LIMIT 1`,
        [customName]
      );
      if (existingCustom.rows[0]) {
        targetInst = existingCustom.rows[0];
      } else {
        const baseShort = customName
          .replace(/[^A-Za-z0-9 ]+/g, " ")
          .trim()
          .split(/\s+/)
          .map((w) => w.slice(0, 4).toUpperCase())
          .join("-")
          .slice(0, 16) || "OTHER";
        const uniqueShort = `${baseShort}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
        const createdCustom = await client.query<{ id: string }>(
          `INSERT INTO institutions (name, short_name, status)
           VALUES ($1, $2, 'active')
           ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [customName, uniqueShort]
        );
        targetInst = createdCustom.rows[0];
      }
    } else {
      const mappedShort =
        INSTITUTION_SHORT_MAP[input.institutionIdOrName] ??
        input.institutionIdOrName.replace(/^inst-/, "").toUpperCase();
      const instRes = await client.query<{ id: string }>(
        `SELECT id FROM institutions
         WHERE lower(short_name) = lower($1) OR lower(name) = lower($2) OR id::text = $2
         LIMIT 1`,
        [mappedShort, input.institutionIdOrName]
      );
      targetInst = instRes.rows[0];
    }

    const fallbackInst =
      targetInst ??
      (await client.query<{ id: string }>(`SELECT id FROM institutions ORDER BY created_at LIMIT 1`)).rows[0];
    if (!fallbackInst) throw new DomainError(503, "db.not_seeded", "Institutions catalog missing.");

    // Ensure programme & level rows exist cleanly
    const progRes = await client.query<{ id: string }>(
      `INSERT INTO programmes (institution_id, name)
       VALUES ($1, $2)
       ON CONFLICT (institution_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [fallbackInst.id, input.programme.trim()]
    );
    const lvlRes = await client.query<{ id: string }>(
      `INSERT INTO academic_levels (name)
       VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [input.level.trim()]
    );

    const stuRes = await client.query<{ id: string }>(
      `INSERT INTO students (
         user_id, institution_id, programme_id, academic_level_id,
         student_number, full_name, date_of_birth, gender,
         emergency_contact_name, emergency_contact_phone, next_of_kin
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $9)
       RETURNING id`,
      [
        userId,
        fallbackInst.id,
        progRes.rows[0]!.id,
        lvlRes.rows[0]!.id,
        input.studentNumber.trim(),
        input.fullName.trim(),
        input.dateOfBirth,
        input.gender,
        input.emergencyContactName.trim(),
        input.emergencyContactPhone.trim(),
      ]
    );
    const studentId = stuRes.rows[0]!.id;

    if (input.guardianName && input.guardianPhone) {
      await client.query(
        `INSERT INTO guardians (student_id, name, relationship, phone, consent_recorded_at)
         VALUES ($1, $2, 'Parent / Guardian', $3, now())`,
        [studentId, input.guardianName.trim(), input.guardianPhone.trim()]
      );
    }

    await client.query(
      `INSERT INTO consent_records (user_id, document_type, version, accepted)
       VALUES ($1, 'terms', $2, true), ($1, 'privacy', $2, true)`,
      [userId, input.policyVersion]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, 'student', 'student.registered', 'student', $2::text, jsonb_build_object('email', $3::text, 'gender', $4::text))`,
      [userId, studentId, emailNorm, input.gender]
    );
    await client.query("COMMIT");
    await mirrorSupabaseAuthUser({
      id: userId,
      email: emailNorm,
      phone: input.phone.trim(),
      password: input.password,
      name: input.fullName.trim(),
      role: "student",
    });
    return { userId, studentId, email: emailNorm, name: input.fullName.trim() };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveChangePassword(userId: string, actorRole: RoleName, currentPassword: string, newPassword: string): Promise<void> {
  const pool = requirePool();
  const res = await pool.query<{ password_hash: string; email: string; phone: string | null }>(
    `SELECT password_hash, email, phone FROM users WHERE id = $1 LIMIT 1`,
    [userId]
  );
  if (!res.rows[0]) throw new DomainError(404, "user.not_found", "Account not found.");
  if (!(await verifyPasswordAsync(currentPassword, res.rows[0].password_hash))) {
    throw new DomainError(400, "auth.invalid_current_password", "Current password is incorrect.");
  }
  const newHash = await hashPasswordAsync(newPassword);
  await pool.query(`UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2`, [newHash, userId]);
  await pool.query(
    `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
     VALUES ($1::uuid, $2, 'auth.password_changed', 'user', $3::text, '{}'::jsonb)`,
    [userId, actorRole, userId]
  );
  await mirrorSupabaseAuthUser({
    id: userId,
    email: res.rows[0].email,
    phone: res.rows[0].phone,
    password: newPassword,
    role: actorRole,
  });
}

// -----------------------------------------------------------------------------
// Rooms, Availability & Floor Map
// -----------------------------------------------------------------------------
export interface LiveFloorMapRoom {
  id: string;
  roomNumber: string;
  floor: FloorName;
  floorOrder: number;
  categorySlug: RoomCategorySlug;
  categoryName: string;
  shortLabel: string;
  capacity: number;
  roomGender: StudentGender | "open";
  pricePesewas?: number;
  condition: string;
  status: string;
  beds: {
    id: string;
    bedNumber: string;
    state: "free" | "held" | "occupied" | "unavailable";
    holdExpiresAt?: string;
    allocationId?: string;
    allocationStatus?: string;
    occupant: {
      studentId: string;
      fullName: string;
      gender: StudentGender;
      institutionName: string;
      studentNumber: string;
    } | null;
  }[];
}

export async function liveGetFloorMap(includePrices: boolean): Promise<{
  semester: string;
  rooms: LiveFloorMapRoom[];
  approvedBookings: {
    bookingId: string;
    bookingNo: string;
    quoteNo?: string;
    categorySlug: RoomCategorySlug;
    studentName: string;
    studentGender: StudentGender;
    institutionName: string;
    status: BookingStatus;
  }[];
}> {
  const pool = requirePool();
  const { semesterId } = await getHostelAndSemester(pool);
  const settings = await liveGetSettings();

  const roomsRes = await pool.query<{
    id: string;
    room_number: string;
    floor: FloorName;
    floor_order: number;
    capacity: number;
    condition: string;
    status: string;
    category_slug: RoomCategorySlug;
    category_name: string;
    price_pesewas: string | null;
  }>(`
    SELECT
      r.id, r.room_number, r.floor, r.floor_order, r.capacity, r.condition, r.status,
      rc.slug AS category_slug, rc.name AS category_name,
      fs.amount_pesewas AS price_pesewas
    FROM rooms r
    JOIN room_categories rc ON rc.id = r.room_category_id
    LEFT JOIN fee_structures fs ON fs.room_category_id = rc.id AND fs.semester_id = $1
    ORDER BY r.floor_order ASC, r.room_number ASC
  `, [semesterId]);

  const bedsRes = await pool.query<{
    id: string;
    room_id: string;
    bed_number: string;
    bed_status: string;
    allocation_id: string | null;
    allocation_status: string | null;
    hold_expires_at: Date | null;
    student_id: string | null;
    full_name: string | null;
    gender: StudentGender | null;
    institution_name: string | null;
    student_number: string | null;
  }>(`
    SELECT
      b.id, b.room_id, b.bed_number, b.status AS bed_status,
      a.id AS allocation_id, a.status AS allocation_status, a.hold_expires_at,
      s.id AS student_id, s.full_name, s.gender, s.student_number,
      i.name AS institution_name
    FROM beds b
    LEFT JOIN allocations a ON a.bed_id = b.id AND a.semester_id = $1 AND a.status IN ('held','confirmed','active')
    LEFT JOIN students s ON s.id = a.student_id
    LEFT JOIN institutions i ON i.id = s.institution_id
    ORDER BY b.bed_number ASC
  `, [semesterId]);

  const bedsByRoom = new Map<string, LiveFloorMapRoom["beds"]>();
  const genderByRoom = new Map<string, StudentGender>();

  for (const b of bedsRes.rows) {
    let state: "free" | "held" | "occupied" | "unavailable" = "free";
    if (b.bed_status !== "available") state = "unavailable";
    else if (b.allocation_status === "held") state = "held";
    else if (b.allocation_status === "confirmed" || b.allocation_status === "active") state = "occupied";

    if (b.gender && (b.gender === "male" || b.gender === "female") && !genderByRoom.has(b.room_id)) {
      genderByRoom.set(b.room_id, b.gender);
    }

    const list = bedsByRoom.get(b.room_id) ?? [];
    list.push({
      id: b.id,
      bedNumber: b.bed_number,
      state,
      holdExpiresAt: b.hold_expires_at?.toISOString(),
      allocationId: b.allocation_id ?? undefined,
      allocationStatus: b.allocation_status ?? undefined,
      occupant: b.student_id
        ? {
            studentId: b.student_id,
            fullName: b.full_name ?? "Resident",
            gender: b.gender === "female" ? "female" : "male",
            institutionName: b.institution_name ?? "",
            studentNumber: b.student_number ?? "",
          }
        : null,
    });
    bedsByRoom.set(b.room_id, list);
  }

  const rooms: LiveFloorMapRoom[] = roomsRes.rows.map((r) => ({
    id: r.id,
    roomNumber: r.room_number,
    floor: r.floor,
    floorOrder: r.floor_order,
    categorySlug: r.category_slug,
    categoryName: r.category_name,
    shortLabel: r.category_name.replace("Standard", "Std").replace("with Kitchen", "+ Kit"),
    capacity: r.capacity,
    roomGender: genderByRoom.get(r.id) ?? "open",
    ...(includePrices && r.price_pesewas ? { pricePesewas: Number(r.price_pesewas) } : {}),
    condition: r.condition,
    status: r.status,
    beds: bedsByRoom.get(r.id) ?? [],
  }));

  const readyBookings = await pool.query<{
    id: string;
    booking_no: string;
    quote_no: string | null;
    category_slug: RoomCategorySlug;
    student_name: string;
    gender: StudentGender | null;
    institution_name: string;
    status: BookingStatus;
  }>(`
    SELECT
      bk.id, bk.booking_no, bk.quote_no, bk.status,
      rc.slug AS category_slug,
      s.full_name AS student_name, s.gender,
      i.name AS institution_name
    FROM bookings bk
    JOIN room_categories rc ON rc.id = bk.room_category_id
    JOIN students s ON s.id = bk.student_id
    JOIN institutions i ON i.id = s.institution_id
    WHERE bk.semester_id = $1
      AND bk.status IN ('paid_confirmed', 'approved')
      AND NOT EXISTS (
        SELECT 1 FROM allocations a
        WHERE a.booking_id = bk.id AND a.status IN ('held','confirmed','active')
      )
    ORDER BY bk.created_at ASC
  `, [semesterId]);

  return {
    semester: settings.activeSemesterName,
    rooms,
    approvedBookings: readyBookings.rows.map((b) => ({
      bookingId: b.id,
      bookingNo: b.booking_no,
      quoteNo: b.quote_no ?? undefined,
      categorySlug: b.category_slug,
      studentName: b.student_name,
      studentGender: b.gender === "female" ? "female" : "male",
      institutionName: b.institution_name,
      status: b.status,
    })),
  };
}

// -----------------------------------------------------------------------------
// Request for Quote (RFQ) Lifecycle
// -----------------------------------------------------------------------------
export interface EnrichedQuoteView {
  id: string;
  bookingNo: string;
  quoteNo: string;
  flowType: "quote" | "direct";
  studentId: string;
  studentName: string;
  studentGender: StudentGender;
  studentPhone: string;
  studentEmail: string;
  institutionName: string;
  studentNumber: string;
  categorySlug: RoomCategorySlug;
  categoryName: string;
  floorPreference: string;
  notes?: string;
  status: BookingStatus;
  priceSnapshotPesewas: number;
  quotedAmountPesewas?: number;
  quoteNote?: string;
  quoteSentAt?: string;
  paymentReference?: string;
  paymentProofUrl?: string;
  paymentProofSubmittedAt?: string;
  paymentVerifiedAt?: string;
  decisionReason?: string;
  submittedAt: string;
  allocation?: {
    allocationId: string;
    roomNumber: string;
    bedNumber: string;
    floor: string;
    status: string;
  } | null;
}

export async function liveCreateQuoteRequest(input: {
  studentId: string;
  userId: string;
  categorySlug: RoomCategorySlug;
  floorPreference: string;
  notes?: string;
  policyVersion: string;
}): Promise<{
  id: string;
  bookingNo: string;
  quoteNo: string;
  status: BookingStatus;
  priceSnapshotPesewas: number;
  quotedAmountPesewas?: number;
  quoteNote?: string;
}> {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { hostelId, semesterId } = await getHostelAndSemester(client);

    const catRes = await client.query<{ id: string; name: string; price_pesewas: string | null }>(`
      SELECT rc.id, rc.name, fs.amount_pesewas AS price_pesewas
      FROM room_categories rc
      LEFT JOIN fee_structures fs ON fs.room_category_id = rc.id AND fs.semester_id = $1
      WHERE rc.hostel_id = $2 AND rc.slug = $3
      LIMIT 1
    `, [semesterId, hostelId, input.categorySlug]);
    if (!catRes.rows[0]) throw new DomainError(400, "category.invalid", "Room category not found.");

    const cfgRes = await client.query<{ key: string; value: unknown }>(
      `SELECT key, value FROM system_settings WHERE key IN ('auto_send_quote', 'quote_bank_details')`
    );
    const cfgMap = new Map<string, unknown>();
    for (const r of cfgRes.rows) cfgMap.set(r.key, r.value);
    const autoSendEnabled = cfgMap.get("auto_send_quote") === true;
    const bankDetails = cfgMap.get("quote_bank_details") as QuoteBankDetails | undefined;

    const quoteNo = nextCode("QT");
    const bookingNo = nextCode("BK");
    const price = Number(catRes.rows[0].price_pesewas ?? 0) || null;
    const prefs = { floorPreference: input.floorPreference, notes: input.notes ?? "" };

    const shouldAutoQuote =
      autoSendEnabled && price !== null && price > 0 && hasCompleteBankDetails(bankDetails);
    const status: BookingStatus = shouldAutoQuote ? "quoted" : "quote_requested";
    const autoQuoteNote = shouldAutoQuote
      ? formatHumanizedQuoteMessage(bankDetails, quoteNo)
      : null;

    const bkRes = await client.query<{ id: string }>(
      `INSERT INTO bookings (
         booking_no, quote_no, flow_type, hostel_id, student_id, semester_id,
         room_category_id, status, preferences, submitted_at, price_snapshot_pesewas,
         quoted_amount_pesewas, quote_note, quote_sent_at
       )
       VALUES ($1, $2, 'quote', $3, $4, $5, $6, $7, $8::jsonb, now(), $9, $10, $11, CASE WHEN $12 THEN now() ELSE NULL END)
       RETURNING id`,
      [
        bookingNo,
        quoteNo,
        hostelId,
        input.studentId,
        semesterId,
        catRes.rows[0].id,
        status,
        JSON.stringify(prefs),
        price,
        shouldAutoQuote ? price : null,
        autoQuoteNote,
        shouldAutoQuote,
      ]
    );

    await client.query(
      `INSERT INTO consent_records (user_id, document_type, version, accepted)
       VALUES ($1, 'house_rules', $2, true)`,
      [input.userId, input.policyVersion]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, 'student', 'quote.requested', 'booking', $2::text, jsonb_build_object('quoteNo', $3::text, 'category', $4::text))`,
      [input.userId, bkRes.rows[0]!.id, quoteNo, input.categorySlug]
    );
    if (shouldAutoQuote) {
      await client.query(
        `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
         VALUES (NULL, 'system', 'quote.auto_sent', 'booking', $1::text, jsonb_build_object('quoteNo', $2::text, 'amountPesewas', $3::bigint))`,
        [bkRes.rows[0]!.id, quoteNo, price]
      );
    }

    await client.query("COMMIT");
    return {
      id: bkRes.rows[0]!.id,
      bookingNo,
      quoteNo,
      status,
      priceSnapshotPesewas: price ?? 0,
      ...(shouldAutoQuote ? { quotedAmountPesewas: price ?? 0, quoteNote: autoQuoteNote ?? undefined } : {}),
    };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export interface ListPaginationOptions {
  limit?: number;
  offset?: number;
}

function normalizePagination(
  options?: ListPaginationOptions,
  defaultLimit = 200,
  maxLimit = 250
): { limit: number; offset: number } {
  const rawLimit = options?.limit ?? defaultLimit;
  const rawOffset = options?.offset ?? 0;
  const limit = Number.isFinite(rawLimit) ? Math.min(maxLimit, Math.max(1, Math.trunc(rawLimit))) : defaultLimit;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.trunc(rawOffset)) : 0;
  return { limit, offset };
}

export async function liveListQuotes(
  filterStudentId?: string,
  options?: ListPaginationOptions
): Promise<EnrichedQuoteView[]> {
  const pool = requirePool();
  const { limit, offset } = normalizePagination(
    options,
    filterStudentId ? 50 : 200,
    filterStudentId ? 50 : 250
  );
  const params: unknown[] = [];
  const where = filterStudentId ? `WHERE bk.student_id = $1` : "";
  if (filterStudentId) params.push(filterStudentId);
  params.push(limit, offset);
  const limitIdx = params.length - 1;
  const offsetIdx = params.length;

  const res = await pool.query<{
    id: string;
    booking_no: string;
    quote_no: string | null;
    flow_type: "quote" | "direct";
    student_id: string;
    student_name: string;
    gender: StudentGender | null;
    student_phone: string | null;
    student_email: string;
    institution_name: string;
    student_number: string;
    category_slug: RoomCategorySlug;
    category_name: string;
    preferences: { floorPreference?: string; notes?: string };
    status: BookingStatus;
    price_snapshot_pesewas: string | null;
    quoted_amount_pesewas: string | null;
    quote_note: string | null;
    quote_sent_at: Date | null;
    payment_reference: string | null;
    payment_proof_url: string | null;
    payment_proof_submitted_at: Date | null;
    payment_verified_at: Date | null;
    decision_reason: string | null;
    submitted_at: Date | null;
    created_at: Date;
    alloc_id: string | null;
    room_number: string | null;
    bed_number: string | null;
    floor: string | null;
    alloc_status: string | null;
  }>(`
    SELECT
      bk.id, bk.booking_no, bk.quote_no, bk.flow_type, bk.student_id,
      bk.status, bk.preferences, bk.price_snapshot_pesewas, bk.quoted_amount_pesewas,
      bk.quote_note, bk.quote_sent_at, bk.payment_reference, bk.payment_proof_url, bk.payment_proof_submitted_at, bk.payment_verified_at,
      bk.decision_reason, bk.submitted_at, bk.created_at,
      s.full_name AS student_name, s.gender, s.student_number,
      u.phone AS student_phone, u.email AS student_email,
      i.name AS institution_name,
      rc.slug AS category_slug, rc.name AS category_name,
      a.id AS alloc_id, r.room_number, b.bed_number, r.floor, a.status AS alloc_status
    FROM bookings bk
    JOIN students s ON s.id = bk.student_id
    JOIN users u ON u.id = s.user_id
    JOIN institutions i ON i.id = s.institution_id
    JOIN room_categories rc ON rc.id = bk.room_category_id
    LEFT JOIN allocations a ON a.booking_id = bk.id AND a.status IN ('held','confirmed','active')
    LEFT JOIN beds b ON b.id = a.bed_id
    LEFT JOIN rooms r ON r.id = b.room_id
    ${where}
    ORDER BY bk.created_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `, params);

  return res.rows.map((r) => ({
    id: r.id,
    bookingNo: r.booking_no,
    quoteNo: r.quote_no ?? r.booking_no,
    flowType: r.flow_type,
    studentId: r.student_id,
    studentName: r.student_name,
    studentGender: r.gender === "female" ? "female" : "male",
    studentPhone: r.student_phone ?? "",
    studentEmail: r.student_email,
    institutionName: r.institution_name,
    studentNumber: r.student_number,
    categorySlug: r.category_slug,
    categoryName: r.category_name,
    floorPreference: r.preferences?.floorPreference ?? "any",
    notes: r.preferences?.notes || undefined,
    status: r.status,
    priceSnapshotPesewas: Number(r.price_snapshot_pesewas ?? 0),
    quotedAmountPesewas: r.quoted_amount_pesewas ? Number(r.quoted_amount_pesewas) : undefined,
    quoteNote: r.quote_note ?? undefined,
    quoteSentAt: r.quote_sent_at?.toISOString(),
    paymentReference: r.payment_reference ?? undefined,
    paymentProofUrl: r.payment_proof_url ?? undefined,
    paymentProofSubmittedAt: r.payment_proof_submitted_at?.toISOString(),
    paymentVerifiedAt: r.payment_verified_at?.toISOString(),
    decisionReason: r.decision_reason ?? undefined,
    submittedAt: (r.submitted_at ?? r.created_at).toISOString(),
    allocation: r.alloc_id
      ? {
          allocationId: r.alloc_id,
          roomNumber: r.room_number ?? "",
          bedNumber: r.bed_number ?? "",
          floor: r.floor ?? "",
          status: r.alloc_status ?? "",
        }
      : null,
  }));
}

export async function liveSendQuote(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  quotedAmountPesewas: number,
  quoteNote?: string
) {
  const pool = requirePool();
  try {
    let fallbackNote = DEFAULT_QUOTE_NOTE;
    if (!quoteNote?.trim()) {
      const sRes = await pool.query<{ value: unknown }>(
        `SELECT value FROM system_settings WHERE key = 'default_quote_note' LIMIT 1`
      );
      if (typeof sRes.rows[0]?.value === "string" && sRes.rows[0].value.trim()) {
        fallbackNote = sRes.rows[0].value.trim();
      }
    }
    const res = await pool.query<{ id: string; status: BookingStatus; quoted_amount_pesewas: string }>(
      `UPDATE bookings
       SET status = 'quoted',
           flow_type = 'quote',
           quoted_amount_pesewas = $2,
           price_snapshot_pesewas = $2,
           quote_note = $3,
           quote_sent_at = now(),
           decided_by = $4,
           decided_at = now(),
           updated_at = now()
       WHERE id = $1
         AND status IN ('quote_requested','submitted','needs_info','quoted')
       RETURNING id, status, quoted_amount_pesewas`,
      [bookingId, quotedAmountPesewas, quoteNote?.trim() || fallbackNote, actorId]
    );
    if (!res.rows[0]) throw new DomainError(404, "quote.not_found", "Quote request not found or cannot be quoted.");
    await pool.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'quote.sent', 'booking', $3::text, jsonb_build_object('amountPesewas', $4::bigint))`,
      [actorId, actorRole, bookingId, quotedAmountPesewas]
    );
    return res.rows[0];
  } catch (err) {
    mapPgError(err);
  }
}

export async function liveMarkQuotePaid(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  paymentReference: string,
  amountPesewas?: number
) {
  const pool = requirePool();
  try {
    const res = await pool.query<{ id: string; status: BookingStatus }>(
      `UPDATE bookings
       SET status = 'paid_confirmed',
           quoted_amount_pesewas = COALESCE($2, quoted_amount_pesewas, price_snapshot_pesewas),
           price_snapshot_pesewas = COALESCE($2, quoted_amount_pesewas, price_snapshot_pesewas),
           payment_reference = $3,
           payment_verified_at = now(),
           payment_verified_by = $4,
           decided_by = $4,
           decided_at = now(),
           updated_at = now()
       WHERE id = $1
         AND status IN ('quoted','quote_requested','approved','submitted')
       RETURNING id, status`,
      [bookingId, amountPesewas ?? null, paymentReference.trim(), actorId]
    );
    if (!res.rows[0]) throw new DomainError(404, "quote.not_found", "Quote not found or already finalized.");
    await pool.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'quote.payment_confirmed', 'booking', $3::text, jsonb_build_object('reference', $4::text))`,
      [actorId, actorRole, bookingId, paymentReference.trim()]
    );
    return res.rows[0];
  } catch (err) {
    mapPgError(err);
  }
}

export async function liveRejectQuote(bookingId: string, actorId: string, actorRole: RoleName, reason: string) {
  const pool = requirePool();
  try {
    const res = await pool.query<{ id: string; status: BookingStatus }>(
      `UPDATE bookings
       SET status = 'rejected',
           decision_reason = $2,
           decided_by = $3,
           decided_at = now(),
           updated_at = now()
       WHERE id = $1
         AND status NOT IN ('allocated','active','completed')
       RETURNING id, status`,
      [bookingId, reason.trim(), actorId]
    );
    if (!res.rows[0]) throw new DomainError(404, "quote.not_found", "Quote not found or already allocated.");
    await pool.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'quote.rejected', 'booking', $3::text, jsonb_build_object('reason', $4::text))`,
      [actorId, actorRole, bookingId, reason.trim()]
    );
    return res.rows[0];
  } catch (err) {
    mapPgError(err);
  }
}

export async function liveAllocateBed(bookingId: string, bedId: string, actorId: string, actorRole: RoleName) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bkRes = await client.query<{
      id: string;
      student_id: string;
      semester_id: string;
      status: BookingStatus;
      flow_type: "quote" | "direct";
    }>(
      `SELECT id, student_id, semester_id, status, flow_type FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId]
    );
    const bk = bkRes.rows[0];
    if (!bk) throw new DomainError(404, "booking.not_found", "Booking not found.");
    if (!["approved", "confirmed", "paid_confirmed"].includes(bk.status)) {
      throw new DomainError(409, "booking.not_approved", "Confirm payment or approve before allocating a room & bed.");
    }

    const semRes = await client.query<{ starts_on: Date; ends_on: Date }>(
      `SELECT starts_on, ends_on FROM semesters WHERE id = $1`,
      [bk.semester_id]
    );
    const bedRes = await client.query<{ id: string; room_number: string; bed_number: string; status: string }>(
      `SELECT b.id, r.room_number, b.bed_number, b.status
       FROM beds b JOIN rooms r ON r.id = b.room_id
       WHERE b.id = $1`,
      [bedId]
    );
    const bed = bedRes.rows[0];
    if (!bed || bed.status !== "available") {
      throw new DomainError(409, "bed.unavailable", "Selected bed is unavailable or under maintenance.");
    }

    const allocStatus = bk.status === "paid_confirmed" || bk.status === "confirmed" ? "confirmed" : "held";
    const holdExpires = allocStatus === "held" ? new Date(Date.now() + 48 * 3_600_000) : null;

    // Trigger `allocations_gender_lock_trg` enforces same-gender rule transactionally!
    const aRes = await client.query<{ id: string }>(
      `INSERT INTO allocations (
         booking_id, student_id, bed_id, semester_id, starts_on, ends_on, status, hold_expires_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        bk.id,
        bk.student_id,
        bed.id,
        bk.semester_id,
        semRes.rows[0]!.starts_on,
        semRes.rows[0]!.ends_on,
        allocStatus,
        holdExpires,
      ]
    );

    if (bk.flow_type === "quote" || bk.status === "paid_confirmed") {
      await client.query(
        `UPDATE bookings SET status = 'allocated', updated_at = now() WHERE id = $1`,
        [bk.id]
      );
    }

    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'allocation.created', 'allocation', $3::text, jsonb_build_object('room', $4::text, 'bed', $5::text))`,
      [actorId, actorRole, aRes.rows[0]!.id, bed.room_number, bed.bed_number]
    );

    await client.query("COMMIT");
    return {
      id: aRes.rows[0]!.id,
      bookingId: bk.id,
      studentId: bk.student_id,
      bedId: bed.id,
      roomNumber: bed.room_number,
      bedNumber: bed.bed_number,
      status: allocStatus,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

// -----------------------------------------------------------------------------
// Student Stay & Roommate (Live Portal)
// -----------------------------------------------------------------------------
export async function liveGetStudentStay(studentId: string) {
  const pool = requirePool();
  const stuRes = await pool.query<{
    id: string;
    full_name: string;
    student_number: string;
    gender: StudentGender;
    institution_name: string;
    programme: string | null;
    level: string | null;
    emergency_contact_phone: string | null;
  }>(`
    SELECT
      s.id, s.full_name, s.student_number, s.gender, s.emergency_contact_phone,
      i.name AS institution_name,
      p.name AS programme,
      l.name AS level
    FROM students s
    JOIN institutions i ON i.id = s.institution_id
    LEFT JOIN programmes p ON p.id = s.programme_id
    LEFT JOIN academic_levels l ON l.id = s.academic_level_id
    WHERE s.id = $1
    LIMIT 1
  `, [studentId]);
  const student = stuRes.rows[0];
  if (!student) return null;

  const allocRes = await pool.query<{
    id: string;
    room_id: string;
    room_number: string;
    bed_id: string;
    bed_number: string;
    floor: string;
    capacity: number;
    category_slug: RoomCategorySlug;
    category_name: string;
    status: string;
    starts_on: Date;
    ends_on: Date;
    checked_in_at: Date | null;
  }>(`
    SELECT
      a.id, r.id AS room_id, r.room_number, b.id AS bed_id, b.bed_number,
      r.floor, r.capacity, rc.slug AS category_slug, rc.name AS category_name,
      a.status, a.starts_on, a.ends_on, a.checked_in_at
    FROM allocations a
    JOIN beds b ON b.id = a.bed_id
    JOIN rooms r ON r.id = b.room_id
    JOIN room_categories rc ON rc.id = r.room_category_id
    WHERE a.student_id = $1 AND a.status IN ('held','confirmed','active')
    ORDER BY a.created_at DESC
    LIMIT 1
  `, [studentId]);

  const alloc = allocRes.rows[0] ?? null;
  let roommates: { id: string; bedNumber: string; state: string; roommate: { fullName: string; institutionName: string; level: string } | null }[] = [];

  if (alloc && alloc.capacity > 1) {
    const rmRes = await pool.query<{
      id: string;
      bed_number: string;
      status: string;
      alloc_status: string | null;
      full_name: string | null;
      institution_name: string | null;
      level: string | null;
    }>(`
      SELECT
        b.id, b.bed_number, b.status,
        a.status AS alloc_status,
        s.full_name, i.name AS institution_name, l.name AS level
      FROM beds b
      LEFT JOIN allocations a ON a.bed_id = b.id AND a.status IN ('held','confirmed','active')
      LEFT JOIN students s ON s.id = a.student_id
      LEFT JOIN institutions i ON i.id = s.institution_id
      LEFT JOIN academic_levels l ON l.id = s.academic_level_id
      WHERE b.room_id = $1 AND b.id <> $2
      ORDER BY b.bed_number ASC
    `, [alloc.room_id, alloc.bed_id]);

    roommates = rmRes.rows.map((r) => ({
      id: r.id,
      bedNumber: r.bed_number,
      state: r.alloc_status ? "occupied" : r.status === "available" ? "free" : "unavailable",
      roommate: r.full_name
        ? {
            fullName: r.full_name,
            institutionName: r.institution_name ?? "",
            level: r.level ?? "",
          }
        : null,
    }));
  }

  return {
    student: {
      id: student.id,
      fullName: student.full_name,
      studentNumber: student.student_number,
      gender: student.gender ?? "male",
      institutionName: student.institution_name,
      programme: student.programme ?? "",
      level: student.level ?? "",
      emergencyContactPhone: student.emergency_contact_phone ?? "",
    },
    allocation: alloc
      ? {
          id: alloc.id,
          roomId: alloc.room_id,
          roomNumber: alloc.room_number,
          bedId: alloc.bed_id,
          bedNumber: alloc.bed_number,
          floor: alloc.floor,
          capacity: alloc.capacity,
          categorySlug: alloc.category_slug,
          categoryName: alloc.category_name,
          status: alloc.status,
          startsOn: alloc.starts_on.toISOString().slice(0, 10),
          endsOn: alloc.ends_on.toISOString().slice(0, 10),
          checkedInAt: alloc.checked_in_at?.toISOString() ?? null,
        }
      : null,
    roommates,
  };
}

// -----------------------------------------------------------------------------
// Allocation Check-In / Check-Out
// -----------------------------------------------------------------------------
export async function liveCheckInAllocation(
  allocationId: string,
  actorId: string,
  actorRole: RoleName,
  notes: string
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query<{
      id: string;
      booking_id: string;
      room_number: string;
      bed_number: string;
      status: string;
    }>(
      `UPDATE allocations a
       SET status = 'active',
           checked_in_at = COALESCE(checked_in_at, now()),
           checkin_condition = jsonb_build_object('notes', $2::text, 'recordedBy', $3::text),
           updated_at = now()
       FROM beds b
       JOIN rooms r ON r.id = b.room_id
       WHERE a.id = $1
         AND a.bed_id = b.id
         AND a.status IN ('confirmed','held','active')
       RETURNING a.id, a.booking_id, r.room_number, b.bed_number, a.status`,
      [allocationId, notes, actorId]
    );
    const row = res.rows[0];
    if (!row) throw new DomainError(404, "allocation.not_found", "Allocation not found or cannot be checked in.");

    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'allocation.checked_in', 'allocation', $3::text, jsonb_build_object('room', $4::text, 'bed', $5::text))`,
      [actorId, actorRole, row.id, row.room_number, row.bed_number]
    );
    await client.query("COMMIT");
    return {
      id: row.id,
      bookingId: row.booking_id,
      roomNumber: row.room_number,
      bedNumber: row.bed_number,
      status: row.status,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveCheckOutAllocation(
  allocationId: string,
  actorId: string,
  actorRole: RoleName,
  notes: string
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query<{
      id: string;
      booking_id: string;
      room_number: string;
      bed_number: string;
      status: string;
    }>(
      `UPDATE allocations a
       SET status = 'completed',
           checked_out_at = now(),
           checkout_condition = jsonb_build_object('notes', $2::text, 'recordedBy', $3::text),
           updated_at = now()
       FROM beds b
       JOIN rooms r ON r.id = b.room_id
       WHERE a.id = $1
         AND a.bed_id = b.id
         AND a.status IN ('active','confirmed')
       RETURNING a.id, a.booking_id, r.room_number, b.bed_number, a.status`,
      [allocationId, notes, actorId]
    );
    const row = res.rows[0];
    if (!row) throw new DomainError(404, "allocation.not_found", "Allocation not found or cannot be checked out.");

    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'allocation.checked_out', 'allocation', $3::text, jsonb_build_object('room', $4::text, 'bed', $5::text))`,
      [actorId, actorRole, row.id, row.room_number, row.bed_number]
    );
    await client.query("COMMIT");
    return {
      id: row.id,
      bookingId: row.booking_id,
      roomNumber: row.room_number,
      bedNumber: row.bed_number,
      status: row.status,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

// -----------------------------------------------------------------------------
// Available Rooms (Category + Gender Lock)
// -----------------------------------------------------------------------------
export async function liveGetAvailableRoomsForCategory(
  categorySlug: RoomCategorySlug,
  studentGender?: StudentGender | null
) {
  const map = await liveGetFloorMap(false);
  return map.rooms
    .filter((r) => r.categorySlug === categorySlug && r.status === "active")
    .filter((r) => {
      if (!studentGender) return true;
      return r.roomGender === "open" || r.roomGender === studentGender;
    })
    .map((r) => ({
      id: r.id,
      roomNumber: r.roomNumber,
      floor: r.floor,
      capacity: r.capacity,
      roomGender: r.roomGender,
      freeBeds: r.beds.filter((b) => b.state === "free").map((b) => ({ id: b.id, bedNumber: b.bedNumber })),
    }))
    .filter((r) => r.freeBeds.length > 0);
}

// -----------------------------------------------------------------------------
// Legacy Booking Review Bridge (routes to RFQ/Allocation rules safely)
// -----------------------------------------------------------------------------
export async function liveReviewBooking(
  bookingId: string,
  actorId: string,
  actorRole: RoleName,
  action: "approve" | "reject" | "needs_info",
  reason?: string,
  bedId?: string
) {
  const pool = requirePool();
  if (action === "reject") {
    return liveRejectQuote(bookingId, actorId, actorRole, reason?.trim() || "Declined by manager");
  }
  if (action === "needs_info") {
    const res = await pool.query<{ id: string; status: BookingStatus }>(
      `UPDATE bookings
       SET status = 'needs_info', decision_reason = $2, decided_by = $3, decided_at = now(), updated_at = now()
       WHERE id = $1 AND status IN ('submitted','quote_requested','quoted','needs_info')
       RETURNING id, status`,
      [bookingId, reason?.trim() || "Additional information required.", actorId]
    );
    if (!res.rows[0]) throw new DomainError(404, "booking.not_found", "Booking not found.");
    return res.rows[0];
  }
  // action === 'approve'
  const res = await pool.query<{ id: string; status: BookingStatus }>(
    `UPDATE bookings
     SET status = 'approved', decision_reason = $2, decided_by = $3, decided_at = now(), updated_at = now()
     WHERE id = $1 AND status IN ('submitted','quote_requested','needs_info','approved')
     RETURNING id, status`,
    [bookingId, reason?.trim() || "Approved by manager", actorId]
  );
  if (!res.rows[0]) throw new DomainError(404, "booking.not_found", "Booking not found.");
  if (bedId) {
    const allocation = await liveAllocateBed(bookingId, bedId, actorId, actorRole);
    return { booking: res.rows[0], allocation };
  }
  return { booking: res.rows[0] };
}

// -----------------------------------------------------------------------------
// Manager Students & Documents
// -----------------------------------------------------------------------------
export async function liveListManagerStudents(options?: ListPaginationOptions) {
  const pool = requirePool();
  const { limit, offset } = normalizePagination(options, 200, 250);
  const stuRes = await pool.query<{
    id: string;
    full_name: string;
    gender: StudentGender | null;
    email: string;
    phone: string | null;
    institution_name: string;
    programme: string | null;
    level: string | null;
    student_number: string;
    room_number: string | null;
    bed_number: string | null;
    allocation_status: string | null;
    quote_status: string | null;
    quote_no: string | null;
  }>(`
    SELECT
      s.id, s.full_name, s.gender, s.student_number,
      u.email, u.phone,
      i.name AS institution_name,
      p.name AS programme,
      l.name AS level,
      r.room_number, b.bed_number, a.status AS allocation_status,
      latest_bk.status AS quote_status, latest_bk.quote_no
    FROM students s
    JOIN users u ON u.id = s.user_id
    JOIN institutions i ON i.id = s.institution_id
    LEFT JOIN programmes p ON p.id = s.programme_id
    LEFT JOIN academic_levels l ON l.id = s.academic_level_id
    LEFT JOIN allocations a ON a.student_id = s.id AND a.status IN ('active','confirmed','held')
    LEFT JOIN beds b ON b.id = a.bed_id
    LEFT JOIN rooms r ON r.id = b.room_id
    LEFT JOIN LATERAL (
      SELECT bk.status, bk.quote_no
      FROM bookings bk
      WHERE bk.student_id = s.id
      ORDER BY bk.created_at DESC
      LIMIT 1
    ) latest_bk ON true
    ORDER BY s.created_at DESC
    LIMIT $1 OFFSET $2
  `, [limit, offset]);

  const studentIds = stuRes.rows.map((s) => s.id);
  const docsRes = studentIds.length > 0
    ? await pool.query<{
        id: string;
        student_id: string;
        student_name: string;
        type: string;
        storage_path: string;
        verification_status: string;
        rejection_reason: string | null;
        created_at: Date;
      }>(`
        SELECT d.id, d.student_id, s.full_name AS student_name, d.type, d.storage_path,
               d.verification_status, d.rejection_reason, d.created_at
        FROM student_documents d
        JOIN students s ON s.id = d.student_id
        WHERE d.student_id = ANY($1::uuid[])
        ORDER BY d.created_at DESC
      `, [studentIds])
    : { rows: [] };

  const docsByStudent = new Map<string, typeof docsRes.rows>();
  for (const d of docsRes.rows) {
    const arr = docsByStudent.get(d.student_id) ?? [];
    arr.push(d);
    docsByStudent.set(d.student_id, arr);
  }

  const students = stuRes.rows.map((s) => {
    const docs = docsByStudent.get(s.id) ?? [];
    const verified = docs.length > 0 && docs.every((d) => d.verification_status === "verified");
    return {
      id: s.id,
      fullName: s.full_name,
      gender: s.gender ?? "male",
      email: s.email,
      phone: s.phone ?? "—",
      institutionName: s.institution_name,
      programme: s.programme ?? "—",
      level: s.level ?? "—",
      studentNumber: s.student_number,
      documentsVerified: verified,
      roomNumber: s.room_number ?? "—",
      bedNumber: s.bed_number ?? "—",
      allocationStatus: s.allocation_status ?? "unassigned",
      quoteStatus: s.quote_status ?? null,
      quoteNo: s.quote_no ?? null,
      balancePesewas: 0,
      documents: docs.map((d) => ({
        id: d.id,
        studentId: d.student_id,
        type: d.type,
        fileName: d.storage_path.split("/").pop() || d.storage_path,
        storagePath: d.storage_path,
        verificationStatus: d.verification_status,
        rejectionReason: d.rejection_reason ?? undefined,
        uploadedAt: d.created_at.toISOString(),
      })),
    };
  });

  const pendingDocuments = docsRes.rows
    .filter((d) => d.verification_status === "pending")
    .map((d) => ({
      id: d.id,
      studentId: d.student_id,
      studentName: d.student_name,
      type: d.type,
      fileName: d.storage_path.split("/").pop() || d.storage_path,
      storagePath: d.storage_path,
      verificationStatus: d.verification_status,
      uploadedAt: d.created_at.toISOString(),
    }));

  return { students, pendingDocuments };
}

export async function liveVerifyDocument(
  documentId: string,
  decision: "verified" | "rejected",
  actorId: string,
  actorRole: RoleName,
  reason?: string
) {
  const pool = requirePool();
  const res = await pool.query<{ id: string; verification_status: string; rejection_reason: string | null }>(
    `UPDATE student_documents
     SET verification_status = $2,
         rejection_reason = $3,
         verified_by = $4,
         verified_at = now(),
         updated_at = now()
     WHERE id = $1
     RETURNING id, verification_status, rejection_reason`,
    [documentId, decision, decision === "rejected" ? reason?.trim() || "Unclear document" : null, actorId]
  );
  if (!res.rows[0]) throw new DomainError(404, "document.not_found", "Document not found.");
  await pool.query(
    `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
     VALUES ($1, $2, 'document.reviewed', 'student_document', $3::text, jsonb_build_object('decision', $4::text))`,
    [actorId, actorRole, documentId, decision]
  );
  return {
    id: res.rows[0].id,
    verificationStatus: res.rows[0].verification_status,
    rejectionReason: res.rows[0].rejection_reason ?? undefined,
  };
}

// -----------------------------------------------------------------------------
// Profiles (Staff + Student)
// -----------------------------------------------------------------------------
export async function liveGetStaffProfile(userId: string) {
  const pool = requirePool();
  const res = await pool.query<{
    id: string;
    email: string;
    phone: string | null;
    status: "active" | "suspended";
    mfa_enabled: boolean;
    created_at: Date;
    role: RoleName;
    job_title: string | null;
    student_name: string | null;
  }>(`
    SELECT u.id, u.email, u.phone, u.status, u.mfa_enabled, u.created_at,
           r.name AS role, sp.job_title, s.full_name AS student_name
    FROM users u
    JOIN user_roles ur ON ur.user_id = u.id
    JOIN roles r ON r.id = ur.role_id
    LEFT JOIN staff_profiles sp ON sp.user_id = u.id
    LEFT JOIN students s ON s.user_id = u.id
    WHERE u.id = $1
    LIMIT 1
  `, [userId]);
  const row = res.rows[0];
  if (!row) return null;

  const recentLogs = await pool.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM activity_logs WHERE actor_id = $1`,
    [userId]
  );
  const recentRows = await pool.query<{
    id: string;
    action: string;
    object_type: string;
    object_id: string | null;
    created_at: Date;
  }>(
    `SELECT id, action, object_type, object_id, created_at
     FROM activity_logs
     WHERE actor_id = $1
     ORDER BY created_at DESC
     LIMIT 8`,
    [userId]
  );
  const pendingQuotes = await pool.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM bookings WHERE status IN ('quote_requested','quoted','paid_confirmed')`
  );

  const ROLE_STATIONS: Record<RoleName, { station: string; shiftPolicy: string }> = {
    student: {
      station: "Resident Portal · Kinshasha Avenue",
      shiftPolicy: "30-day resident session · Act 843 privacy safeguards enabled",
    },
    porter: {
      station: "24/7 Front Desk · Kinshasha Avenue",
      shiftPolicy: "8-hour staff session · Curfew & visitor log enforcement",
    },
    manager: {
      station: "Management & Allocation Office · Kinshasha Avenue",
      shiftPolicy: "8-hour staff session · Quotes, payment confirmation & gender-locked allocations",
    },
    owner: {
      station: "Executive Oversight · TEWU Hospitality",
      shiftPolicy: "8-hour staff session · Read-only audit, approvals & fee governance",
    },
    laundry_staff: {
      station: "Laundry Desk · Kinshasha Avenue",
      shiftPolicy: "8-hour staff session · Drop-off intake & order tracking",
    },
    super_admin: {
      station: "System Administration · TEWU Hospitality",
      shiftPolicy: "8-hour staff session · RBAC, policies, semester rollover & immutable audit trail",
    },
  };
  const roleMeta = ROLE_STATIONS[row.role] ?? ROLE_STATIONS.manager;

  return {
    user: {
      id: row.id,
      name: row.student_name ?? row.job_title ?? row.email.split("@")[0] ?? "User",
      email: row.email,
      phone: row.phone ?? "",
      role: row.role,
      status: row.status,
      mfaEnabled: row.mfa_enabled,
      createdAt: row.created_at.toISOString(),
    },
    summary: {
      station: roleMeta.station,
      shiftPolicy: roleMeta.shiftPolicy,
      actionsRecorded: Number(recentLogs.rows[0]?.count ?? 0),
      activeQueueItems: Number(pendingQuotes.rows[0]?.count ?? 0),
      metrics: [
        { label: "Role", value: row.role.replace(/_/g, " ") },
        { label: "Activity Logged", value: String(recentLogs.rows[0]?.count ?? 0) },
        { label: "Active Quotes", value: String(pendingQuotes.rows[0]?.count ?? 0) },
      ],
      recentActions: recentRows.rows.map((a) => ({
        id: a.id,
        action: a.action,
        summary: `${a.action.replace(/\./g, " ")} (${a.object_type}${a.object_id ? ` · ${a.object_id.slice(0, 8)}` : ""})`,
        createdAt: a.created_at.toISOString(),
      })),
    },
  };
}

export async function liveUpdateStaffProfile(
  userId: string,
  actorRole: RoleName,
  data: { name?: string; phone?: string; mfaEnabled?: boolean }
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (data.phone !== undefined || typeof data.mfaEnabled === "boolean") {
      await client.query(
        `UPDATE users
         SET phone = COALESCE($2, phone),
             mfa_enabled = COALESCE($3, mfa_enabled),
             updated_at = now()
         WHERE id = $1`,
        [
          userId,
          data.phone ? data.phone.trim() : null,
          typeof data.mfaEnabled === "boolean" ? data.mfaEnabled : null,
        ]
      );
    }
    if (data.name || data.phone) {
      const h = await client.query<{ id: string }>(`SELECT id FROM hostels WHERE code = 'TEWU-MAIN' LIMIT 1`);
      if (h.rows[0]) {
        await client.query(
          `INSERT INTO staff_profiles (user_id, hostel_id, job_title, phone, status)
           VALUES ($1, $2, COALESCE($3, 'Staff'), $4, 'active')
           ON CONFLICT (user_id) DO UPDATE SET
             job_title = COALESCE($3, staff_profiles.job_title),
             phone = COALESCE($4, staff_profiles.phone)`,
          [userId, h.rows[0].id, data.name?.trim() ?? null, data.phone?.trim() ?? null]
        );
      }
    }
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1::uuid, $2, 'profile.updated', 'user', $3::text, '{}'::jsonb)`,
      [userId, actorRole, userId]
    );
    await client.query("COMMIT");
    const updated = await liveGetStaffProfile(userId);
    if (!updated) throw new DomainError(404, "user.not_found", "User not found.");
    return updated.user;
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveGetStudentProfile(userId: string, studentId?: string) {
  const pool = requirePool();
  const uRes = await pool.query<{
    id: string;
    email: string;
    phone: string | null;
    status: string;
    mfa_enabled: boolean;
    created_at: Date;
  }>(`SELECT id, email, phone, status, mfa_enabled, created_at FROM users WHERE id = $1 LIMIT 1`, [userId]);
  const user = uRes.rows[0];
  if (!user) return null;

  let student = null;
  let stay = null;
  if (studentId) {
    const stayData = await liveGetStudentStay(studentId);
    if (stayData) {
      const sExtra = await pool.query<{
        date_of_birth: Date;
        emergency_contact_name: string | null;
        guardian_name: string | null;
        guardian_phone: string | null;
      }>(`
        SELECT s.date_of_birth, s.emergency_contact_name,
               g.name AS guardian_name, g.phone AS guardian_phone
        FROM students s
        LEFT JOIN guardians g ON g.student_id = s.id
        WHERE s.id = $1
        LIMIT 1
      `, [studentId]);
      const extra = sExtra.rows[0];
      const s = (stayData.student ?? {}) as Record<string, unknown>;
      student = {
        ...stayData.student,
        userId: user.id,
        dateOfBirth: extra?.date_of_birth ? extra.date_of_birth.toISOString().slice(0, 10) : "",
        emergencyContactName: extra?.emergency_contact_name ?? "",
        emergencyContactPhone: typeof s.emergencyContactPhone === "string" ? s.emergencyContactPhone : "",
        nextOfKin: typeof s.nextOfKin === "string" ? s.nextOfKin : "",
        guardianName: extra?.guardian_name ?? undefined,
        guardianPhone: extra?.guardian_phone ?? undefined,
        isMinor: typeof s.isMinor === "boolean" ? s.isMinor : false,
        documentsVerified: false,
        documentsUploaded: Array.isArray(s.documentsUploaded) ? s.documentsUploaded : [],
      };
      if (stayData.allocation) {
        const settings = await liveGetSettings();
        stay = {
          roomNumber: stayData.allocation.roomNumber,
          bedNumber: stayData.allocation.bedNumber,
          floor: stayData.allocation.floor,
          status: stayData.allocation.status,
          semester: settings.activeSemesterName,
        };
      }
    }
  }

  return {
    userId: user.id,
    email: user.email,
    phone: user.phone ?? "",
    status: user.status,
    mfaEnabled: user.mfa_enabled,
    createdAt: user.created_at.toISOString(),
    student,
    stay,
  };
}

export async function liveUpdateStudentProfile(
  studentId: string,
  userId: string,
  data: {
    phone?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    nextOfKin?: string;
    guardianName?: string;
    guardianPhone?: string;
  }
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (data.phone) {
      await client.query(`UPDATE users SET phone = $2, updated_at = now() WHERE id = $1`, [userId, data.phone.trim()]);
    }
    await client.query(
      `UPDATE students
       SET emergency_contact_name = COALESCE($2, emergency_contact_name),
           emergency_contact_phone = COALESCE($3, emergency_contact_phone),
           next_of_kin = COALESCE($4, $2, next_of_kin),
           updated_at = now()
       WHERE id = $1`,
      [
        studentId,
        data.emergencyContactName?.trim() ?? null,
        data.emergencyContactPhone?.trim() ?? null,
        data.nextOfKin?.trim() ?? null,
      ]
    );
    if (data.guardianName && data.guardianPhone) {
      const existing = await client.query<{ id: string }>(`SELECT id FROM guardians WHERE student_id = $1 LIMIT 1`, [studentId]);
      if (existing.rows[0]) {
        await client.query(
          `UPDATE guardians SET name = $2, phone = $3, updated_at = now() WHERE id = $1`,
          [existing.rows[0].id, data.guardianName.trim(), data.guardianPhone.trim()]
        );
      } else {
        await client.query(
          `INSERT INTO guardians (student_id, name, relationship, phone, consent_recorded_at)
           VALUES ($1, $2, 'Parent / Guardian', $3, now())`,
          [studentId, data.guardianName.trim(), data.guardianPhone.trim()]
        );
      }
    }
    await client.query("COMMIT");
    return liveGetStudentProfile(userId, studentId);
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

// -----------------------------------------------------------------------------
// Admin Users & System Settings
// -----------------------------------------------------------------------------
export async function liveListUsers() {
  const pool = requirePool();
  const res = await pool.query<{
    id: string;
    email: string;
    phone: string | null;
    status: "active" | "suspended";
    mfa_enabled: boolean;
    created_at: Date;
    role: RoleName;
    job_title: string | null;
    student_name: string | null;
  }>(`
    SELECT u.id, u.email, u.phone, u.status, u.mfa_enabled, u.created_at,
           r.name AS role, sp.job_title, s.full_name AS student_name
    FROM users u
    JOIN user_roles ur ON ur.user_id = u.id
    JOIN roles r ON r.id = ur.role_id
    LEFT JOIN staff_profiles sp ON sp.user_id = u.id
    LEFT JOIN students s ON s.user_id = u.id
    ORDER BY u.created_at DESC
  `);

  return res.rows.map((r) => ({
    id: r.id,
    name: r.student_name ?? r.job_title ?? r.email.split("@")[0] ?? "User",
    email: r.email,
    phone: r.phone ?? "",
    role: r.role,
    status: r.status,
    mfaEnabled: r.mfa_enabled,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function liveCreateStaffUser(input: {
  name: string;
  email: string;
  phone: string;
  role: RoleName;
  password: string;
  actorId: string;
  actorRole: RoleName;
}) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { hostelId } = await getHostelAndSemester(client);
    const emailNorm = input.email.trim().toLowerCase();
    const pwdHash = await hashPasswordAsync(input.password);

    const uRes = await client.query<{ id: string }>(
      `INSERT INTO users (email, phone, password_hash, status)
       VALUES ($1, $2, $3, 'active')
       RETURNING id`,
      [emailNorm, input.phone.trim(), pwdHash]
    );
    const userId = uRes.rows[0]!.id;

    const rRes = await client.query<{ id: string }>(`SELECT id FROM roles WHERE name = $1 LIMIT 1`, [input.role]);
    if (!rRes.rows[0]) throw new DomainError(400, "role.invalid", "Selected role does not exist.");

    await client.query(
      `INSERT INTO user_roles (user_id, role_id, hostel_id) VALUES ($1, $2, $3)`,
      [userId, rRes.rows[0].id, hostelId]
    );
    await client.query(
      `INSERT INTO staff_profiles (user_id, hostel_id, job_title, phone, status)
       VALUES ($1, $2, $3, $4, 'active')`,
      [userId, hostelId, input.name.trim(), input.phone.trim()]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'admin.user_created', 'user', $3::text, jsonb_build_object('email', $4::text, 'role', $5::text))`,
      [input.actorId, input.actorRole, userId, emailNorm, input.role]
    );
    await client.query("COMMIT");
    await mirrorSupabaseAuthUser({
      id: userId,
      email: emailNorm,
      phone: input.phone.trim(),
      password: input.password,
      name: input.name.trim(),
      role: input.role,
    });
    return {
      id: userId,
      name: input.name.trim(),
      email: emailNorm,
      phone: input.phone.trim(),
      role: input.role,
      status: "active" as const,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveUpdateUserAccount(input: {
  userId: string;
  role?: RoleName;
  status?: "active" | "suspended";
  actorId: string;
  actorRole: RoleName;
}) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (input.status) {
      await client.query(
        `UPDATE users SET status = $2, updated_at = now() WHERE id = $1`,
        [input.userId, input.status]
      );
    }
    if (input.role) {
      const { hostelId } = await getHostelAndSemester(client);
      const rRes = await client.query<{ id: string }>(`SELECT id FROM roles WHERE name = $1 LIMIT 1`, [input.role]);
      if (!rRes.rows[0]) throw new DomainError(400, "role.invalid", "Selected role does not exist.");
      await client.query(`DELETE FROM user_roles WHERE user_id = $1`, [input.userId]);
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, hostel_id) VALUES ($1, $2, $3)`,
        [input.userId, rRes.rows[0].id, hostelId]
      );
    }
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'admin.user_updated', 'user', $3::text, jsonb_build_object('role', $4::text, 'status', $5::text))`,
      [input.actorId, input.actorRole, input.userId, input.role ?? null, input.status ?? null]
    );
    await client.query("COMMIT");
    const users = await liveListUsers();
    const found = users.find((u) => u.id === input.userId);
    if (!found) throw new DomainError(404, "user.not_found", "User not found.");
    return found;
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveUpdateSystemSettings(
  patch: Partial<{
    activeAcademicYear: string;
    activeSemesterName: string;
    allocationMode: AllocationMode;
    bedHoldHours: number;
    minCheckinPercent: number;
    visitingHoursStart: string;
    visitingHoursEnd: string;
    allowMinorsWithGuardian: boolean;
    policyVersion: string;
  }>,
  actorId: string,
  actorRole: RoleName
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const upsert = async (key: string, val: unknown) => {
      await client.query(
        `INSERT INTO system_settings (key, value, updated_by, updated_at)
         VALUES ($1, $2::jsonb, $3, now())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = $3, updated_at = now()`,
        [key, JSON.stringify(val), actorId]
      );
    };
    if (patch.activeAcademicYear !== undefined) await upsert("active_academic_year", patch.activeAcademicYear);
    if (patch.activeSemesterName !== undefined) await upsert("active_semester_label", patch.activeSemesterName);
    if (patch.allocationMode !== undefined) await upsert("allocation_mode", patch.allocationMode);
    if (patch.bedHoldHours !== undefined) await upsert("bed_hold_hours", patch.bedHoldHours);
    if (patch.minCheckinPercent !== undefined) await upsert("min_checkin_percent", patch.minCheckinPercent);
    if (patch.allowMinorsWithGuardian !== undefined) await upsert("allow_minors_with_guardian", patch.allowMinorsWithGuardian);
    if (patch.policyVersion !== undefined) await upsert("policy_version", patch.policyVersion);
    if (patch.visitingHoursStart !== undefined || patch.visitingHoursEnd !== undefined) {
      const current = await liveGetSettings();
      await upsert("visiting_hours", {
        start: patch.visitingHoursStart ?? current.visitingHoursStart,
        end: patch.visitingHoursEnd ?? current.visitingHoursEnd,
      });
    }
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'admin.settings_updated', 'system_settings', 'global', $3::jsonb)`,
      [actorId, actorRole, JSON.stringify(patch)]
    );
    await client.query("COMMIT");
    return liveGetSettings();
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveEndAllocation(
  allocationId: string,
  actorId: string,
  actorRole: RoleName,
  reason: string
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query<{ id: string; booking_id: string; student_id: string; bed_id: string; status: string }>(
      `UPDATE allocations
       SET status = 'released',
           checked_out_at = COALESCE(checked_out_at, now()),
           checkout_condition = jsonb_build_object('notes', $2::text, 'recordedBy', $3::text, 'endedByManager', true),
           updated_at = now()
       WHERE id = $1 AND status IN ('held','confirmed','active')
       RETURNING id, booking_id, student_id, bed_id, status`,
      [allocationId, reason.trim() || "Allocation ended by management", actorId]
    );
    const row = res.rows[0];
    if (!row) throw new DomainError(404, "allocation.not_found", "Allocation not found or already ended.");
    await client.query(`UPDATE bookings SET status = 'cancelled', updated_at = now() WHERE id = $1`, [row.booking_id]);
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'allocation.ended', 'allocation', $3::text, jsonb_build_object('reason', $4::text, 'bookingId', $5::text))`,
      [actorId, actorRole, row.id, reason.trim() || "Allocation ended by management", row.booking_id]
    );
    await client.query("COMMIT");
    return { id: row.id, bookingId: row.booking_id, status: row.status };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveReassignAllocation(
  allocationId: string,
  newBedId: string,
  actorId: string,
  actorRole: RoleName
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{ id: string; booking_id: string; bed_id: string; status: string }>(
      `SELECT id, booking_id, bed_id, status FROM allocations WHERE id = $1 FOR UPDATE`,
      [allocationId]
    );
    const alloc = current.rows[0];
    if (!alloc) throw new DomainError(404, "allocation.not_found", "Allocation not found.");
    if (!["held", "confirmed", "active"].includes(alloc.status)) {
      throw new DomainError(409, "allocation.not_active", "Only active/held allocations can be reassigned.");
    }
    if (alloc.bed_id === newBedId) throw new DomainError(400, "allocation.same_bed", "Student is already on this bed.");

    const bedRes = await client.query<{ id: string; room_number: string; bed_number: string; room_status: string; bed_status: string }>(
      `SELECT b.id, r.room_number, b.bed_number, r.status AS room_status, b.status AS bed_status
       FROM beds b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1`,
      [newBedId]
    );
    const bed = bedRes.rows[0];
    if (!bed) throw new DomainError(404, "bed.not_found", "Selected bed not found.");
    if (bed.room_status !== "available" || bed.bed_status !== "available") {
      throw new DomainError(409, "bed.unavailable", "Selected bed is unavailable or under maintenance.");
    }

    const updated = await client.query<{ id: string }>(
      `UPDATE allocations SET bed_id = $2, updated_at = now() WHERE id = $1 RETURNING id`,
      [allocationId, newBedId]
    );
    if (!updated.rows[0]) throw new DomainError(404, "allocation.not_found", "Allocation not found.");

    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'allocation.reassigned', 'allocation', $3::text, jsonb_build_object('fromBedId', $4::text, 'toBedId', $5::text, 'room', $6::text, 'bed', $7::text))`,
      [actorId, actorRole, allocationId, alloc.bed_id, newBedId, bed.room_number, bed.bed_number]
    );

    await client.query("COMMIT");
    return { id: allocationId, bookingId: alloc.booking_id, bedId: newBedId, roomNumber: bed.room_number, bedNumber: bed.bed_number };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveResetSemesterBookings(
  actorId: string,
  actorRole: RoleName,
  reason: string
) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { semesterId } = await getHostelAndSemester(client);
    const allocRes = await client.query<{ count: string }>(
      `WITH upd AS (
         UPDATE allocations SET status = 'released', updated_at = now(), checkout_condition = COALESCE(checkout_condition, jsonb_build_object('notes',$2::text,'resetBy',$1::text))
         WHERE semester_id = $3 AND status IN ('held','confirmed','active')
         RETURNING 1
       ) SELECT count(*)::text AS count FROM upd`,
      [actorId, reason.trim() || "Semester booking reset", semesterId]
    );
    const bookRes = await client.query<{ count: string }>(
      `WITH upd AS (
         UPDATE bookings SET status = 'cancelled', updated_at = now(), decision_reason = $2, decided_by = $1, decided_at = now()
         WHERE semester_id = $3 AND status NOT IN ('cancelled','rejected','completed','lapsed')
         RETURNING 1
       ) SELECT count(*)::text AS count FROM upd`,
      [actorId, reason.trim() || "Semester booking reset", semesterId]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, 'bookings.reset_semester', 'semester', $3::text, jsonb_build_object('allocationsReleased', $4::text, 'bookingsCancelled', $5::text, 'reason', $6::text))`,
      [actorId, actorRole, semesterId, allocRes.rows[0]?.count ?? "0", bookRes.rows[0]?.count ?? "0", reason.trim() || "Semester booking reset"]
    );
    await client.query("COMMIT");
    return { semesterId, allocationsReleased: Number(allocRes.rows[0]?.count ?? 0), bookingsCancelled: Number(bookRes.rows[0]?.count ?? 0) };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}

export async function liveSubmitQuotePaymentReference(
  bookingId: string,
  studentUserId: string,
  paymentReference: string,
  paymentProofUrl?: string
) {
  const pool = requirePool();
  try {
    const proof = paymentProofUrl?.trim() || null;
    const res = await pool.query<{ id: string; payment_reference: string | null; payment_proof_url: string | null; status: BookingStatus }>(
      `UPDATE bookings bk
       SET payment_reference = $2,
           payment_proof_url = COALESCE($4, bk.payment_proof_url),
           payment_proof_submitted_at = CASE WHEN $4 IS NOT NULL THEN now() ELSE bk.payment_proof_submitted_at END,
           updated_at = now()
       FROM students s
       WHERE bk.id = $1
         AND bk.student_id = s.id
         AND s.user_id = $3
         AND bk.status IN ('quoted','approved','quote_requested','submitted')
       RETURNING bk.id, bk.payment_reference, bk.payment_proof_url, bk.status`,
      [bookingId, paymentReference.trim(), studentUserId, proof]
    );
    const row = res.rows[0];
    if (!row) throw new DomainError(404, "quote.not_found", "Quote not found or not ready for payment reference.");
    await pool.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, 'student', 'quote.payment_reference_submitted', 'booking', $2::text, jsonb_build_object('reference', $3::text, 'hasProof', $4::boolean))`,
      [studentUserId, bookingId, paymentReference.trim(), Boolean(proof)]
    );
    return row;
  } catch (err) {
    mapPgError(err);
  }
}


export async function liveListSemesters() {
  const pool = requirePool();
  const hostel = await pool.query<{ id: string }>(`SELECT id FROM hostels ORDER BY created_at LIMIT 1`);
  if (!hostel.rows[0]) return [];
  const res = await pool.query<{
    id: string; name: string; status: string; starts_on: Date; ends_on: Date;
    academic_year: string; booking_count: string; allocation_count: string;
  }>(`
    SELECT s.id, s.name, s.status, s.starts_on, s.ends_on, ay.label AS academic_year,
      (SELECT COUNT(*)::text FROM bookings b WHERE b.semester_id = s.id) AS booking_count,
      (SELECT COUNT(*)::text FROM allocations a WHERE a.semester_id = s.id) AS allocation_count
    FROM semesters s
    JOIN academic_years ay ON ay.id = s.academic_year_id
    WHERE ay.hostel_id = $1
    ORDER BY s.starts_on DESC, s.created_at DESC
  `, [hostel.rows[0].id]);
  return res.rows.map((r) => ({
    id: r.id, name: r.name, status: r.status,
    startsOn: r.starts_on.toISOString().slice(0, 10),
    endsOn: r.ends_on.toISOString().slice(0, 10),
    academicYear: r.academic_year,
    bookingCount: Number(r.booking_count),
    allocationCount: Number(r.allocation_count),
  }));
}

export async function liveRolloverSemester(input: {
  academicYearLabel: string; semesterName: string; startsOn: string; endsOn: string;
  applicationOpensAt: string; applicationClosesAt: string; actorId: string; actorRole: RoleName; closeCurrentBookings?: boolean;
}) {
  const pool = requirePool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const hostel = await client.query<{ id: string }>(`SELECT id FROM hostels ORDER BY created_at LIMIT 1`);
    if (!hostel.rows[0]) throw new DomainError(503, "db.not_seeded", "Hostel not initialized.");
    const hostelId = hostel.rows[0].id;
    const prev = await client.query<{ id: string; name: string }>(
      `SELECT s.id, s.name FROM semesters s JOIN academic_years ay ON ay.id = s.academic_year_id
       WHERE ay.hostel_id = $1 AND s.status = 'open' ORDER BY s.starts_on DESC LIMIT 1`,
      [hostelId]
    );
    if (prev.rows[0]) {
      await client.query(`UPDATE semesters SET status = 'closed', updated_at = now() WHERE id = $1`, [prev.rows[0].id]);
      if (input.closeCurrentBookings !== false) {
        await client.query(`UPDATE allocations SET status = 'ended', updated_at = now(), checked_out_at = COALESCE(checked_out_at, now())
           WHERE semester_id = $1 AND status IN ('held','confirmed','active')`, [prev.rows[0].id]);
        await client.query(`UPDATE bookings SET status = 'completed', updated_at = now(), decision_reason = COALESCE(decision_reason, 'Semester closed (rollover)')
           WHERE semester_id = $1 AND status IN ('approved','paid_confirmed','allocated','active','quoted','quote_requested','submitted')`, [prev.rows[0].id]);
      }
    }
    const ay = await client.query<{ id: string }>(
      `INSERT INTO academic_years (hostel_id, label, starts_on, ends_on, status)
       VALUES ($1,$2,$3::date,$4::date,'active')
       ON CONFLICT (hostel_id, label) DO UPDATE SET status='active', updated_at=now() RETURNING id`,
      [hostelId, input.academicYearLabel.trim(), input.startsOn, input.endsOn]
    );
    const sem = await client.query<{ id: string }>(
      `INSERT INTO semesters (academic_year_id, name, starts_on, ends_on, application_opens_at, application_closes_at, status)
       VALUES ($1,$2,$3::date,$4::date,$5::timestamptz,$6::timestamptz,'open') RETURNING id`,
      [ay.rows[0]!.id, input.semesterName.trim(), input.startsOn, input.endsOn, input.applicationOpensAt, input.applicationClosesAt]
    );
    await client.query(
      `INSERT INTO system_settings (key, value, updated_at)
       VALUES ('active_academic_year', to_jsonb($1::text), now()), ('active_semester_label', to_jsonb($2::text), now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [input.academicYearLabel.trim(), input.semesterName.trim()]
    );
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1,$2,'semester.rolled_over','semester',$3::text,jsonb_build_object('previousSemesterId',$4::text,'newSemesterName',$5::text,'academicYear',$6::text))`,
      [input.actorId, input.actorRole, sem.rows[0]!.id, prev.rows[0]?.id ?? null, input.semesterName.trim(), input.academicYearLabel.trim()]
    );
    await client.query("COMMIT");
    return { previousSemesterId: prev.rows[0]?.id ?? null, newSemesterId: sem.rows[0]!.id };
  } catch (err) {
    await client.query("ROLLBACK");
    mapPgError(err);
  } finally {
    client.release();
  }
}
