import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __tewuPgPool?: Pool };

export function getDbPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;

  if (!globalForPg.__tewuPgPool) {
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");
    const sslMode = process.env.DATABASE_SSL?.trim().toLowerCase();
    const ssl =
      isLocal || sslMode === "disable" || sslMode === "false"
        ? undefined
        : sslMode === "strict" || sslMode === "verify-full"
          ? true
          : { rejectUnauthorized: false }; // default for Supabase pooler compatibility
    globalForPg.__tewuPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl,
    });
  }
  return globalForPg.__tewuPgPool;
}
