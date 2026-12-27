import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcListSemesters } from "@/lib/data/service";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.settings");
  if ("error" in auth) return auth.error;
  try {
    const rows = await svcListSemesters(req.headers.get("host"));
    return jsonOk(rows, "/api/v1/semesters", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/semesters", startedAt);
  }
}
