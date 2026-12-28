import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { sendQuoteSchema } from "@/lib/domain/schemas";
import { svcSendQuote } from "@/lib/data/service";
import { resolveUserIdForBooking, sendPushToUser } from "@/lib/push/web-push";
import { createProblem, formatGhs } from "@/lib/format";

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
    const parsed = sendQuoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check quote amount",
          "Enter a valid amount in Ghana cedis.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const host = req.headers.get("host");
    const result = await svcSendQuote(
      id,
      auth.session.userId,
      auth.session.role,
      Math.round(parsed.data.quotedAmountGhs * 100),
      parsed.data.quoteNote,
      host
    );

    const owner = await resolveUserIdForBooking(id, host).catch(() => null);
    if (owner) {
      await sendPushToUser(
        owner.userId,
        {
          title: `Quote ${owner.quoteNo} is ready`,
          body: `Official fee: ${formatGhs(Math.round(parsed.data.quotedAmountGhs * 100))}. Open your portal to view bank payment details.`,
          url: "/student/apply",
          tag: `quote-${owner.quoteNo}`,
        },
        host
      ).catch(() => undefined);
    }

    return jsonOk(result, "/api/v1/quotes/[id]/send-quote", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/send-quote", startedAt);
  }
}
