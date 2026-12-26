import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { ROOM_CATEGORIES, TEWU_ROOMS } from "../src/lib/data/tewu-rooms";
import { INSTITUTIONS } from "../src/lib/domain/engine";
import { hashPassword } from "../src/lib/auth/session";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const rawVal = trimmed.slice(eqIdx + 1).trim();
    const val = rawVal.replace(/^"(.*)"$/, "$1");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set in .env.local or environment");
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });

  const client = await pool.connect();
  try {
    console.log("Connected to Supabase PostgreSQL.");

    // 1. Apply baseline + integrity schema migration
    const migrationPath = path.resolve(
      process.cwd(),
      "db/migrations/0001_tewu_baseline_schema.sql"
    );
    const sql = fs.readFileSync(migrationPath, "utf8");
    await client.query(sql);
    console.log("Applied 0001_tewu_baseline_schema.sql successfully.");

    // 2. Enable Row Level Security (RLS) on all public tables (deny-by-default for anon/authenticated PostgREST)
    const tablesRes = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    );
    for (const row of tablesRes.rows) {
      await client.query(
        `ALTER TABLE public."${row.tablename}" ENABLE ROW LEVEL SECURITY;`
      );
    }
    console.log(`Enabled RLS on ${tablesRes.rows.length} public tables.`);

    // 3. Seed core hostel, roles, institutions, academic period, 5 categories, 79 rooms, 150 beds
    await client.query("BEGIN");

    const hostelRes = await client.query<{ id: string }>(
      `INSERT INTO hostels (code, name, address, email)
       VALUES ('TEWU-MAIN', 'Tewu Hospitality', 'Accra, Ghana', 'info@tewuhospitality.gh')
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`
    );
    const hostelId = hostelRes.rows[0]!.id;

    const roles: [string, string][] = [
      ["student", "Resident or applicant from partner institutions"],
      ["porter", "Desk and floor staff; room visibility without finance"],
      ["manager", "Day-to-day operations, allocations, payment approval"],
      ["owner", "Financial oversight, arrears, second-approver"],
      ["laundry_staff", "Laundry queue and collection"],
      ["super_admin", "Users, roles, settings, and audit log"],
    ];
    for (const [name, description] of roles) {
      await client.query(
        `INSERT INTO roles (name, description) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING`,
        [name, description]
      );
    }

    for (const inst of INSTITUTIONS) {
      await client.query(
        `INSERT INTO institutions (name, short_name) VALUES ($1, $2) ON CONFLICT (short_name) DO NOTHING`,
        [inst.name, inst.shortName]
      );
    }

    const ayRes = await client.query<{ id: string }>(
      `INSERT INTO academic_years (hostel_id, label, starts_on, ends_on, status)
       VALUES ($1, '2026/2027', '2026-09-01', '2027-07-31', 'active')
       ON CONFLICT (hostel_id, label) DO UPDATE SET status = 'active'
       RETURNING id`,
      [hostelId]
    );
    const academicYearId = ayRes.rows[0]!.id;

    const existingSem = await client.query<{ id: string }>(
      `SELECT id FROM semesters WHERE academic_year_id = $1 AND name = 'Semester 1'`,
      [academicYearId]
    );
    let semesterId: string;
    if (existingSem.rows[0]) {
      semesterId = existingSem.rows[0].id;
    } else {
      const semRes = await client.query<{ id: string }>(
        `INSERT INTO semesters (academic_year_id, name, starts_on, ends_on, application_opens_at, application_closes_at, status)
         VALUES ($1, 'Semester 1', '2026-09-01', '2027-01-31', '2026-07-01T00:00:00Z', '2026-10-31T23:59:59Z', 'open')
         RETURNING id`,
        [academicYearId]
      );
      semesterId = semRes.rows[0]!.id;
    }

    // Seed 5 room categories + fee structures
    const categoryIdBySlug = new Map<string, string>();
    for (const cat of ROOM_CATEGORIES) {
      const catRes = await client.query<{ id: string }>(
        `INSERT INTO room_categories (hostel_id, slug, name, description, beds_per_room, has_kitchen)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (hostel_id, slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [hostelId, cat.slug, cat.name, cat.description, cat.bedsPerRoom, cat.hasKitchen]
      );
      const catId = catRes.rows[0]!.id;
      categoryIdBySlug.set(cat.slug, catId);

      await client.query(
        `INSERT INTO fee_structures (room_category_id, semester_id, amount_pesewas, deposit_pesewas, min_checkin_pesewas)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (room_category_id, semester_id) DO NOTHING`,
        [catId, semesterId, cat.pricePesewas, cat.depositPesewas, cat.minCheckinPesewas]
      );
    }

    // Seed all 79 rooms and 150 beds from TEWU ROOMS.xlsx
    for (const room of TEWU_ROOMS) {
      const catId = categoryIdBySlug.get(room.categorySlug)!;
      const roomRes = await client.query<{ id: string }>(
        `INSERT INTO rooms (hostel_id, room_number, floor, floor_order, room_category_id, capacity)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (hostel_id, room_number) DO UPDATE SET floor = EXCLUDED.floor
         RETURNING id`,
        [hostelId, room.roomNumber, room.floor, room.floorOrder, catId, room.capacity]
      );
      const roomId = roomRes.rows[0]!.id;

      for (let b = 1; b <= room.capacity; b += 1) {
        await client.query(
          `INSERT INTO beds (room_id, bed_number)
           VALUES ($1, $2)
           ON CONFLICT (room_id, bed_number) DO NOTHING`,
          [roomId, `Bed ${b}`]
        );
      }
    }

    // Seed system settings
    await client.query(
      `INSERT INTO system_settings (key, value)
       VALUES
         ('bed_hold_hours', '48'::jsonb),
         ('min_checkin_percent', '50'::jsonb),
         ('visiting_hours', '{"start":"08:00","end":"20:00"}'::jsonb),
         ('policy_version', '"v1.0"'::jsonb)
       ON CONFLICT (key) DO NOTHING`
    );

    // Seed default manager & admin users if not present
    const pwdHash = hashPassword("Tewu@2026");
    const staffSeeds: [string, string, string][] = [
      ["manager@tewuhospitality.gh", "0244100001", "manager"],
      ["owner@tewuhospitality.gh", "0244100003", "owner"],
      ["porter@tewuhospitality.gh", "0244100004", "porter"],
      ["laundry@tewuhospitality.gh", "0244100005", "laundry_staff"],
      ["admin@tewuhospitality.gh", "0244100006", "super_admin"],
    ];
    for (const [email, phone, roleName] of staffSeeds) {
      const uRes = await client.query<{ id: string }>(
        `INSERT INTO users (email, phone, password_hash, mfa_enabled)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone
         RETURNING id`,
        [email, phone, pwdHash]
      );
      const rRes = await client.query<{ id: string }>(
        `SELECT id FROM roles WHERE name = $1`,
        [roleName]
      );
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, hostel_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [uRes.rows[0]!.id, rRes.rows[0]!.id, hostelId]
      );
    }

    await client.query("COMMIT");

    // 4. Live verification query
    const counts = await client.query<{
      categories: string;
      rooms: string;
      beds: string;
      institutions: string;
      roles: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM room_categories) AS categories,
        (SELECT COUNT(*) FROM rooms) AS rooms,
        (SELECT COUNT(*) FROM beds) AS beds,
        (SELECT COUNT(*) FROM institutions) AS institutions,
        (SELECT COUNT(*) FROM roles) AS roles
    `);
    console.log("Live Supabase PostgreSQL verification:", counts.rows[0]);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration/seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
