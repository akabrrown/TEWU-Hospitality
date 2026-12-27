import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { markQuotePaidSchema } from "@/lib/domain/schemas";
import { svcMarkQuotePaid } from "@/lib/data/service";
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
    const parsed = markQuotePaidSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check payment confirmation",
          "Enter the bank transfer reference or teller slip number.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const result = await svcMarkQuotePaid(
      id,
      auth.session.userId,
      auth.session.role,
      parsed.data.paymentReference,
      parsed.data.amountGhs ? Math.round(parsed.data.amountGhs * 100) : undefined,
      req.headers.get("host")
    );
    return jsonOk(result, "/api/v1/quotes/[id]/mark-paid", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/mark-paid", startedAt);
  }
}
