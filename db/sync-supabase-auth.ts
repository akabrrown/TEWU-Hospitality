/**
 * Backfills Supabase Auth (`auth.users`) from `public.users` using the same UUIDs,
 * so every TEWU account created directly in PostgreSQL is also visible in the
 * Supabase dashboard under Authentication -> Users.
 *
 * App sign-in still verifies `public.users.password_hash` (scrypt); on the next
 * successful app login its password is synced to the Auth mirror automatically.
 */
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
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

async function main() {
  loadEnvLocal();
  const cs = process.env.DATABASE_URL;
  if (!cs) throw new Error("DATABASE_URL is not set");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");

  const pool = new Pool({ connectionString: cs, ssl: { rejectUnauthorized: false } });
  const users = await pool.query<{
    id: string;
    email: string;
    phone: string | null;
    full_name: string | null;
    role: string | null;
  }>(`
    SELECT u.id, u.email, u.phone, s.full_name, r.name AS role
    FROM users u
    LEFT JOIN students s ON s.user_id = u.id
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    ORDER BY u.created_at
  `);
  await pool.end();

  console.log(`Supabase project: ${supabaseUrl}`);
  console.log(`Public users found: ${users.rows.length}`);

  for (const u of users.rows) {
    await mirrorSupabaseAuthUser({
      id: u.id,
      email: u.email,
      phone: u.phone,
      name: u.full_name ?? undefined,
      role: u.role ?? undefined,
    });
  }

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (key) {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, "")}/auth/v1/admin/users`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { users?: unknown[] } | unknown[];
      const count = Array.isArray(data) ? data.length : (data.users?.length ?? 0);
      console.log(`Supabase Auth users now: ${count}`);
    }
  }
  console.log("Supabase Auth sync finished.");
}

main().catch((e) => {
  console.error("Sync failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
