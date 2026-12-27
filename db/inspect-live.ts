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

async function main() {
  loadEnvLocal();
  const cs = process.env.DATABASE_URL;
  if (!cs) {
    console.log("NO DATABASE_URL");
    return;
  }
  const pool = new Pool({
    connectionString: cs,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
  const c = await pool.connect();
  try {
    const tables = [
      "hostels","users","roles","user_roles","institutions","academic_years","semesters",
      "room_categories","fee_structures","rooms","beds","students","bookings","allocations",
      "invoices","payments","receipts","laundry_requests","maintenance_requests","visitors",
      "room_inspections","security_incidents","announcements","system_settings","activity_logs",
    ];
    for (const t of tables) {
      const r = await c.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM "${t}"`);
      console.log(`${t}: ${r.rows[0]?.cnt}`);
    }
    const users = await c.query<{ email: string; role: string }>(`
      SELECT u.email, COALESCE(r.name, 'none') AS role
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      ORDER BY u.created_at
    `);
    console.log("Existing users:", users.rows);
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("DB inspect error:", e.message);
  process.exit(1);
});
