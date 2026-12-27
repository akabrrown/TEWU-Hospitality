import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcEndAllocation } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "allocations.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { reason?: string };
    const reason = String(body.reason ?? "").trim();
    if (reason.length < 3) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Reason required", "Provide a short reason for ending this allocation."),
        { status: 400 }
      );
    }
    const result = await svcEndAllocation(id, auth.session.userId, auth.session.role, reason, req.headers.get("host"));
    return jsonOk(result, "/api/v1/allocations/[id]/end", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/allocations/[id]/end", startedAt);
  }
}
