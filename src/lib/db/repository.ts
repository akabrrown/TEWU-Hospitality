import crypto from "node:crypto";
import { getDbPool } from "./pool";
import type { AllocationMode } from "@/lib/domain/types";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

export function isLiveDbEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export async function dbGetAllocationMode(): Promise<AllocationMode | null> {
  const pool = getDbPool();
  if (!pool) return null;
  try {
    const res = await pool.query<{ value: string }>(
      `SELECT value::text AS value FROM system_settings WHERE key = 'allocation_mode'`
    );
    const raw = res.rows[0]?.value?.replace(/^"|"$/g, "");
    if (raw === "student_picks" || raw === "manager_assigns") {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export async function dbSetAllocationMode(
  mode: AllocationMode,
  actorId: string,
  actorRole: string
): Promise<boolean> {
  const pool = getDbPool();
  if (!pool) return false;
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
       VALUES ($1, 'settings.allocation_mode_changed', 'system_settings', 'allocation_mode', jsonb_build_object('mode', $2::text, 'actor_ref', $3::text))`,
      [actorRole, mode, actorId]
    );
    await client.query("COMMIT");
    return true;
  } catch {
    await client.query("ROLLBACK");
    return false;
  } finally {
    client.release();
  }
}

export async function dbGetLiveRoomSummary(): Promise<
  {
    slug: RoomCategorySlug;
    name: string;
    totalRooms: number;
    totalBeds: number;
    occupiedBeds: number;
    heldBeds: number;
    freeBeds: number;
    pricePesewas: number;
  }[] | null
> {
  const pool = getDbPool();
  if (!pool) return null;
  try {
    const res = await pool.query<{
      slug: RoomCategorySlug;
      name: string;
      total_rooms: string;
      total_beds: string;
      occupied_beds: string;
      held_beds: string;
      price_pesewas: string;
    }>(`
      SELECT
        rc.slug,
        rc.name,
        COUNT(DISTINCT r.id) AS total_rooms,
        COUNT(DISTINCT b.id) AS total_beds,
        COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('confirmed','active')) AS occupied_beds,
        COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'held') AS held_beds,
        COALESCE(MAX(fs.amount_pesewas), 0) AS price_pesewas
      FROM room_categories rc
      LEFT JOIN rooms r ON r.room_category_id = rc.id
      LEFT JOIN beds b ON b.room_id = r.id
      LEFT JOIN allocations a ON a.bed_id = b.id AND a.status IN ('held','confirmed','active')
      LEFT JOIN fee_structures fs ON fs.room_category_id = rc.id
      GROUP BY rc.id, rc.slug, rc.name
      ORDER BY MAX(fs.amount_pesewas) ASC, rc.name ASC
    `);
    if (res.rows.length === 0) return null;
    return res.rows.map((r) => {
      const totalBeds = Number(r.total_beds);
      const occupiedBeds = Number(r.occupied_beds);
      const heldBeds = Number(r.held_beds);
      return {
        slug: r.slug,
        name: r.name,
        totalRooms: Number(r.total_rooms),
        totalBeds,
        occupiedBeds,
        heldBeds,
        freeBeds: Math.max(0, totalBeds - occupiedBeds - heldBeds),
        pricePesewas: Number(r.price_pesewas),
      };
    });
  } catch {
    return null;
  }
}

export async function dbRecordAuditEvent(input: {
  actorRole: string;
  action: string;
  objectType: string;
  objectId: string;
  summary: string;
}): Promise<void> {
  const pool = getDbPool();
  if (!pool) return;
  try {
    await pool.query(
      `INSERT INTO activity_logs (actor_role, action, object_type, object_id, new_values)
       VALUES ($1, $2, $3, $4, jsonb_build_object('summary', $5::text))`,
      [input.actorRole, input.action, input.objectType, input.objectId, input.summary]
    );
  } catch {
    // Non-blocking audit fallback if offline
  }
}

export async function dbPersistStudentRegistration(input: {
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  institutionShortOrName: string;
  studentNumber: string;
  dateOfBirth: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  policyVersion: string;
}): Promise<{ userId: string; studentId: string } | null> {
  const pool = getDbPool();
  if (!pool) return null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const userRes = await client.query<{ id: string }>(
      `INSERT INTO users (email, phone, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone
       RETURNING id`,
      [input.email.toLowerCase(), input.phone, input.passwordHash]
    );
    const userId = userRes.rows[0]!.id;

    const instRes = await client.query<{ id: string }>(
      `SELECT id FROM institutions WHERE name = $1 OR short_name = $1 LIMIT 1`,
      [input.institutionShortOrName]
    );
    const fallbackInst =
      instRes.rows[0] ??
      (await client.query<{ id: string }>(`SELECT id FROM institutions LIMIT 1`)).rows[0];
    if (!fallbackInst) {
      await client.query("ROLLBACK");
      return null;
    }

    const stuRes = await client.query<{ id: string }>(
      `INSERT INTO students (
         user_id, institution_id, student_number, full_name, date_of_birth,
         emergency_contact_name, emergency_contact_phone, next_of_kin
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $6)
       ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      [
        userId,
        fallbackInst.id,
        input.studentNumber,
        input.fullName,
        input.dateOfBirth,
        input.emergencyContactName,
        input.emergencyContactPhone,
      ]
    );
    const studentId = stuRes.rows[0]!.id;

    await client.query(
      `INSERT INTO consent_records (user_id, document_type, version, accepted)
       VALUES ($1, 'terms', $2, true), ($1, 'privacy', $2, true)`,
      [userId, input.policyVersion]
    );

    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1, 'student', 'student.registered', 'student', $2, jsonb_build_object('email', $3::text))`,
      [userId, studentId, input.email.toLowerCase()]
    );

    await client.query("COMMIT");
    return { userId, studentId };
  } catch {
    await client.query("ROLLBACK");
    return null;
  } finally {
    client.release();
  }
}

export async function dbVerifyReceiptByCode(publicCode: string): Promise<{
  valid: boolean;
  receiptNo?: string;
  amountPesewas?: number;
  issuedAt?: string;
} | null> {
  const pool = getDbPool();
  if (!pool) return null;
  try {
    const res = await pool.query<{
      receipt_no: string;
      amount_pesewas: string;
      issued_at: Date;
    }>(
      `SELECT r.receipt_no, p.amount_pesewas, r.issued_at
       FROM receipts r
       JOIN payments p ON p.id = r.payment_id
       WHERE UPPER(r.public_code) = UPPER($1)
         AND p.decision = 'approved'
       LIMIT 1`,
      [publicCode.trim()]
    );
    if (!res.rows[0]) return null;
    return {
      valid: true,
      receiptNo: res.rows[0].receipt_no,
      amountPesewas: Number(res.rows[0].amount_pesewas),
      issuedAt: res.rows[0].issued_at.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function dbEnsurePublicReceipt(input: {
  receiptNo: string;
  publicCode: string;
  amountPesewas: number;
  studentEmail: string;
}): Promise<string | null> {
  // Persists audit record of issued QR receipt into Supabase activity_logs
  const id = crypto.randomUUID();
  await dbRecordAuditEvent({
    actorRole: "manager",
    action: "receipt.issued",
    objectType: "receipt",
    objectId: input.receiptNo,
    summary: `Issued QR receipt ${input.receiptNo} (${input.publicCode}) for ${input.amountPesewas} pesewas`,
  });
  return id;
}
