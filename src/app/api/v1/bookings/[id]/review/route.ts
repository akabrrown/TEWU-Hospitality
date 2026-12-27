import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { reviewBookingSchema } from "@/lib/domain/schemas";
import { svcReviewBooking } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.review", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = reviewBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid review action", "Check your inputs.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const result = await svcReviewBooking(
      id,
      auth.session.userId,
      auth.session.role,
      parsed.data.action,
      parsed.data.reason,
      parsed.data.bedId,
      req.headers.get("host")
    );
    return jsonOk(result, "/api/v1/bookings/[id]/review", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/bookings/[id]/review", startedAt);
  }
}
