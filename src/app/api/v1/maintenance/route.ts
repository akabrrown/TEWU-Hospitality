import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createMaintenanceSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  try {
    const items =
      auth.session.role === "student"
        ? tewuEngine.maintenanceRequests.filter((m) => m.reportedBy === auth.session.userId)
        : tewuEngine.maintenanceRequests;
    return jsonOk(items, "/api/v1/maintenance", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/maintenance", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "maintenance.create", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createMaintenanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Check maintenance details", "Provide room, category, and description.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }
    const item = tewuEngine.createMaintenance(
      parsed.data.roomNumber,
      auth.session.userId,
      auth.session.name,
      parsed.data.category,
      parsed.data.priority,
      parsed.data.description
    );
    return jsonOk(item, "/api/v1/maintenance", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/maintenance", startedAt);
  }
}
