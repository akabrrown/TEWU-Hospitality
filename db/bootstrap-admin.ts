import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { hashPassword } from "../src/lib/auth/session";
import { mirrorSupabaseAuthUser } from "../src/lib/db/supabase-auth";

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

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return undefined;
  return process.argv[idx + 1];
}

async function main() {
  loadEnvLocal();
  const email = (getArg("--email") || process.env.BOOTSTRAP_ADMIN_EMAIL || "").trim().toLowerCase();
  const phone = (getArg("--phone") || process.env.BOOTSTRAP_ADMIN_PHONE || "").trim();
  const name = (getArg("--name") || process.env.BOOTSTRAP_ADMIN_NAME || "").trim();
  const password = getArg("--password") || process.env.BOOTSTRAP_ADMIN_PASSWORD || "";

  if (!email || !email.includes("@")) {
    throw new Error("Provide --email admin@yourdomain.com (or BOOTSTRAP_ADMIN_EMAIL)");
  }
  if (!/^0\d{9}$|^\+233\d{9}$/.test(phone)) {
    throw new Error("Provide --phone with a valid Ghana number (e.g. 0275599559)");
  }
  if (name.length < 2) {
    throw new Error("Provide --name \"Your Full Name\"");
  }
  if (password.length < 10) {
    throw new Error("Provide --password with at least 10 characters");
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const hostel = await client.query<{ id: string }>(
      `SELECT id FROM hostels WHERE code = 'TEWU-MAIN' LIMIT 1`
    );
    if (!hostel.rows[0]) throw new Error("TEWU-MAIN hostel not found. Run db:migrate first.");
    const hostelId = hostel.rows[0].id;

    const pwdHash = hashPassword(password);
    const uRes = await client.query<{ id: string }>(
      `INSERT INTO users (email, phone, password_hash, status, mfa_enabled)
       VALUES ($1, $2, $3, 'active', true)
       ON CONFLICT (email) DO UPDATE
         SET phone = EXCLUDED.phone,
             password_hash = EXCLUDED.password_hash,
             status = 'active'
       RETURNING id`,
      [email, phone, pwdHash]
    );
    const userId = uRes.rows[0]!.id;

    const roleRes = await client.query<{ id: string }>(
      `SELECT id FROM roles WHERE name = 'super_admin' LIMIT 1`
    );
    if (!roleRes.rows[0]) throw new Error("super_admin role missing");

    await client.query(
      `INSERT INTO user_roles (user_id, role_id, hostel_id)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [userId, roleRes.rows[0].id, hostelId]
    );

    await client.query(
      `INSERT INTO staff_profiles (user_id, hostel_id, job_title, phone, status)
       VALUES ($1, $2, $3, $4, 'active')
       ON CONFLICT (user_id) DO UPDATE
         SET job_title = EXCLUDED.job_title,
             phone = EXCLUDED.phone,
             status = 'active'`,
      [userId, hostelId, name, phone]
    );

    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_role, action, object_type, object_id, new_values)
       VALUES ($1::uuid, 'super_admin', 'admin.bootstrapped', 'user', $2::text, jsonb_build_object('email', $3::text, 'name', $4::text))`,
      [userId, userId, email, name]
    );

    await client.query("COMMIT");
    await mirrorSupabaseAuthUser({
      id: userId,
      email,
      phone,
      password,
      name,
      role: "super_admin",
    });
    console.log(`Super Admin ready: ${name} <${email}> (${userId})`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("Bootstrap failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
