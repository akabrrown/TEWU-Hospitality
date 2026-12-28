import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { rejectQuoteSchema } from "@/lib/domain/schemas";
import { svcRejectQuote } from "@/lib/data/service";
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

    const host = req.headers.get("host");
    const result = await svcRejectQuote(
      id,
      auth.session.userId,
      auth.session.role,
      parsed.data.reason,
      host
    );

    const owner = await resolveUserIdForBooking(id, host).catch(() => null);
    if (owner) {
      await sendPushToUser(
        owner.userId,
        {
          title: `Update on Quote ${owner.quoteNo}`,
          body: "Open your student portal to view management's update.",
          url: "/student/apply",
          tag: `quote-${owner.quoteNo}`,
        },
        host
      ).catch(() => undefined);
    }

    return jsonOk(result, "/api/v1/quotes/[id]/reject", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/reject", startedAt);
  }
}
