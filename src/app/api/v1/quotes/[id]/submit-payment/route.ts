import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcSubmitQuotePaymentReference } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.create_own", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { paymentReference?: string };
    const paymentReference = String(body.paymentReference ?? "").trim();
    if (paymentReference.length < 3 || paymentReference.length > 80) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid payment reference", "Enter the bank transfer/deposit reference (3-80 characters)."),
        { status: 400 }
      );
    }
    const result = await svcSubmitQuotePaymentReference(id, auth.session.userId, paymentReference, req.headers.get("host"));
    return jsonOk(result, "/api/v1/quotes/[id]/submit-payment", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/submit-payment", startedAt);
  }
}
