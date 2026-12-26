import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { updateAllocationModeSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { dbSetAllocationMode } from "@/lib/db/repository";
import { createProblem } from "@/lib/format";

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, undefined, true);
  if ("error" in auth) return auth.error;

  if (auth.session.role !== "manager" && auth.session.role !== "super_admin") {
    return NextResponse.json(
      createProblem(
        403,
        "auth.forbidden",
        "Access denied",
        "Only Managers and Super Admins can change the room allocation mode."
      ),
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateAllocationModeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid mode", "Choose student_picks or manager_assigns."),
        { status: 400 }
      );
    }
    const settings = tewuEngine.updateAllocationMode(
      parsed.data.allocationMode,
      auth.session.userId,
      auth.session.role
    );
    await dbSetAllocationMode(
      parsed.data.allocationMode,
      auth.session.userId,
      auth.session.role
    );
    return jsonOk(
      { allocationMode: settings.allocationMode },
      "/api/v1/settings/allocation-mode",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/settings/allocation-mode", startedAt);
  }
}
