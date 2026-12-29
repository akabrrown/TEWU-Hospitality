import { Pool, type PoolConfig } from "pg";

const globalForPg = globalThis as unknown as { __tewuPgPool?: Pool };

export function buildPoolOptions(env: Record<string, string | undefined>): PoolConfig {
  const connectionString = env.DATABASE_URL ?? "";
  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");
  const isServerless =
    env.VERCEL === "1" ||
    Boolean(env.AWS_LAMBDA_FUNCTION_NAME) ||
    env.NODE_ENV === "production";

  const parsedMax = Number.parseInt(env.DATABASE_POOL_MAX ?? "", 10);
  const max = Number.isFinite(parsedMax) && parsedMax > 0
    ? Math.min(20, Math.max(1, parsedMax))
    : isServerless
      ? 3
      : 5;

  const sslMode = env.DATABASE_SSL?.trim().toLowerCase();
  const ssl =
    isLocal || sslMode === "disable" || sslMode === "false"
      ? undefined
      : sslMode === "strict" || sslMode === "verify-full"
        ? true
        : { rejectUnauthorized: false }; // default for Supabase pooler compatibility

  return {
    connectionString,
    max,
    idleTimeoutMillis: isServerless ? 10_000 : 30_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 15_000,
    ssl,
  };
}

export function getDbPool(): Pool | null {
  if (!process.env.DATABASE_URL) return null;

  if (!globalForPg.__tewuPgPool) {
    globalForPg.__tewuPgPool = new Pool(buildPoolOptions(process.env));
  }
  return globalForPg.__tewuPgPool;
}
