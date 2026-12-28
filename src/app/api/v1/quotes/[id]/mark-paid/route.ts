import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { markQuotePaidSchema } from "@/lib/domain/schemas";
import { svcMarkQuotePaid } from "@/lib/data/service";
import { resolveUserIdForBooking, sendPushToUser } from "@/lib/push/web-push";
import { createProblem } from "@/lib/format";

export const runtime = "nodejs";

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

    const host = req.headers.get("host");
    const result = await svcMarkQuotePaid(
      id,
      auth.session.userId,
      auth.session.role,
      parsed.data.paymentReference,
      parsed.data.amountGhs ? Math.round(parsed.data.amountGhs * 100) : undefined,
      host
    );

    const owner = await resolveUserIdForBooking(id, host).catch(() => null);
    if (owner) {
      await sendPushToUser(
        owner.userId,
        {
          title: `Payment confirmed · ${owner.quoteNo}`,
          body: "Your bank payment has been verified. Management is assigning your room and bed.",
          url: "/student/apply",
          tag: `quote-${owner.quoteNo}`,
        },
        host
      ).catch(() => undefined);
    }

    return jsonOk(result, "/api/v1/quotes/[id]/mark-paid", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/mark-paid", startedAt);
  }
}
