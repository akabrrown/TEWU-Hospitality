import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcReassignAllocation } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "allocations.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as { newBedId?: string };
    const newBedId = String(body.newBedId ?? "").trim();
    if (!newBedId) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Bed required", "Select the new bed to assign."),
        { status: 400 }
      );
    }
    const result = await svcReassignAllocation(id, newBedId, auth.session.userId, auth.session.role, req.headers.get("host"));
    return jsonOk(result, "/api/v1/allocations/[id]/reassign", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/allocations/[id]/reassign", startedAt);
  }
}
