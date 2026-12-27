import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcSubmitQuotePaymentReference } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

const MAX_PROOF_BYTES = 1_500_000; // ~1.5MB (base64 payload will be larger)

function isAllowedProofDataUrl(value: string) {
  return /^data:image\/(png|jpeg|jpg|webp);base64,[a-z0-9+/=\s]+$/i.test(value);
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.create_own", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { paymentReference?: string; paymentProofUrl?: string };
    const paymentReference = String(body.paymentReference ?? "").trim();
    if (paymentReference.length < 3 || paymentReference.length > 80) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid payment reference", "Enter the bank transfer/deposit reference (3-80 characters)."),
        { status: 400 }
      );
    }

    const paymentProofUrl = typeof body.paymentProofUrl === "string" ? body.paymentProofUrl.trim() : "";
    if (!paymentProofUrl) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Proof of payment required", "Upload a PNG/JPG/WEBP screenshot or photo of your payment (max 1.5MB)."),
        { status: 400 }
      );
    }
    if (!isAllowedProofDataUrl(paymentProofUrl) || paymentProofUrl.length > MAX_PROOF_BYTES * 1.4) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid proof of payment", "Upload a PNG/JPG/WEBP image up to 1.5MB."),
        { status: 400 }
      );
    }

    const result = await svcSubmitQuotePaymentReference(
      id,
      auth.session.userId,
      paymentReference,
      paymentProofUrl || undefined,
      req.headers.get("host")
    );
    return jsonOk(result, "/api/v1/quotes/[id]/submit-payment", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes/[id]/submit-payment", startedAt);
  }
}
