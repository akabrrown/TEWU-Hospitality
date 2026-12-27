import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

function loadEnvLocal() {
  const p = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!process.env[k]) process.env[k] = v;
  }
}

const SEEDED_MOCK_EMAILS = [
  "manager@tewuhospitality.gh",
  "finance@tewuhospitality.gh",
  "owner@tewuhospitality.gh",
  "porter@tewuhospitality.gh",
  "laundry@tewuhospitality.gh",
  "admin@tewuhospitality.gh",
];

async function main() {
  loadEnvLocal();
  const cs = process.env.DATABASE_URL;
  if (!cs) throw new Error("DATABASE_URL is not set");

  const pool = new Pool({ connectionString: cs, ssl: { rejectUnauthorized: false } });
  const c = await pool.connect();
  try {
    // Safety guard: refuse to delete mock accounts unless at least 1 real super_admin exists!
    const realAdmins = await c.query<{ cnt: string }>(`
      SELECT COUNT(*) AS cnt
      FROM users u
      JOIN user_roles ur ON ur.user_id = u.id
      JOIN roles r ON r.id = ur.role_id
      WHERE r.name = 'super_admin'
        AND lower(u.email) <> ALL($1::text[])
    `, [SEEDED_MOCK_EMAILS]);

    if (Number(realAdmins.rows[0]?.cnt ?? 0) < 1) {
      throw new Error(
        "Refusing to remove seeded staff accounts: no real super_admin exists yet. Run `npm run db:bootstrap-admin` first!"
      );
    }

    await c.query("BEGIN");
    const del = await c.query<{ email: string }>(`
      DELETE FROM users
      WHERE lower(email) = ANY($1::text[])
        AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.decided_by = users.id)
        AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.decided_by = users.id OR p.recorded_by = users.id)
      RETURNING email
    `, [SEEDED_MOCK_EMAILS]);
    await c.query("COMMIT");
    console.log("Removed seeded mock staff accounts from live Supabase:", del.rows.map((r) => r.email));
  } catch (err) {
    await c.query("ROLLBACK");
    throw err;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("Cleanup blocked:", e instanceof Error ? e.message : e);
  process.exit(1);
});
