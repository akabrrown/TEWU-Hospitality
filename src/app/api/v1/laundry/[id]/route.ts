import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { updateLaundryStatusSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "laundry.process", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateLaundryStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid laundry update", "Check status and item count.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }
    const updated = tewuEngine.advanceLaundry(
      id,
      parsed.data.status,
      auth.session.userId,
      auth.session.role,
      parsed.data.verifiedCount,
      parsed.data.tagNo
    );
    return jsonOk(updated, "/api/v1/laundry/[id]", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/laundry/[id]", startedAt);
  }
}
