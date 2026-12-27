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
  if (!cs) throw new Error("DATABASE_URL is not set");

  const pool = new Pool({
    connectionString: cs,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
  const client = await pool.connect();
  try {
    const sqlPath = path.resolve(process.cwd(), "db/migrations/0002_rfq_and_gender_lock.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    await client.query(sql);
    console.log("Applied 0002_rfq_and_gender_lock.sql successfully.");

    // Ensure RLS is enabled on all public tables
    const tablesRes = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    );
    for (const row of tablesRes.rows) {
      await client.query(`ALTER TABLE public."${row.tablename}" ENABLE ROW LEVEL SECURITY;`);
    }
    console.log(`Verified RLS enabled on ${tablesRes.rows.length} public tables.`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("Migration 0002 failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
