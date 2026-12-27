import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcResetSemesterBookings } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.settings", true);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json().catch(() => ({}))) as { confirm?: string; reason?: string };
    if (body.confirm !== "RESET BOOKINGS") {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Confirmation required", "Type RESET BOOKINGS to confirm this action."),
        { status: 400 }
      );
    }
    const reason = String(body.reason ?? "").trim() || "Semester booking reset";
    const result = await svcResetSemesterBookings(auth.session.userId, auth.session.role, reason, req.headers.get("host"));
    return jsonOk(result, "/api/v1/admin/reset-bookings", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/reset-bookings", startedAt);
  }
}
