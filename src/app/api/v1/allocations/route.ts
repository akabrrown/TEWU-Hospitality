import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { allocateBedSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";
import { withInFlightLock } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "allocations.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = allocateBedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid allocation request", "Provide bookingId and bedId.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const allocation = await withInFlightLock(`alloc:${parsed.data.bedId}`, async () =>
      tewuEngine.allocateBed(
        parsed.data.bookingId,
        parsed.data.bedId,
        auth.session.userId,
        auth.session.role
      )
    );
    return jsonOk(allocation, "/api/v1/allocations", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/allocations", startedAt);
  }
}
