import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { rejectQuoteSchema } from "@/lib/domain/schemas";
import { svcRejectQuote } from "@/lib/data/service";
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
    const parsed = rejectQuoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Rejection reason required",
          "Provide a clear reason (at least 3 characters).",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const result = await svcRejectQuote(
      id,
      auth.session.userId,
      auth.session.role,
      parsed.data.reason,
      req.headers.get("host")
    );
    return jsonOk(result, "/api/v1/quotes/[id]/reject", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/reject", startedAt);
  }
}
