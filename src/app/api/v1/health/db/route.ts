import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { getDbPool } from "@/lib/db/pool";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "audit.view");
  if ("error" in auth) return auth.error;

  try {
    const pool = getDbPool();
    if (!pool) {
      return jsonOk(
        { connected: false, mode: "in-memory-fallback" },
        "/api/v1/health/db",
        startedAt
      );
    }
    const res = await pool.query<{
      rooms: string;
      beds: string;
      categories: string;
      pg_version: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM rooms) AS rooms,
        (SELECT COUNT(*) FROM beds) AS beds,
        (SELECT COUNT(*) FROM room_categories) AS categories,
        version() AS pg_version
    `);
    return jsonOk(
      { connected: true, mode: "supabase-postgres", ...res.rows[0] },
      "/api/v1/health/db",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/health/db", startedAt);
  }
}
