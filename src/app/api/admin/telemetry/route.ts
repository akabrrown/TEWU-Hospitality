import { NextRequest } from "next/server";
import { requireAuth, jsonOk } from "@/lib/api-helpers";
import { getTelemetrySnapshot } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "audit.view");
  if ("error" in auth) return auth.error;
  return jsonOk(getTelemetrySnapshot(), "/api/admin/telemetry", startedAt);
}
