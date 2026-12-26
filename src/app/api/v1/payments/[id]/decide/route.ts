import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { decidePaymentSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { dbEnsurePublicReceipt, dbRecordAuditEvent } from "@/lib/db/repository";
import { createProblem } from "@/lib/format";
import { withInFlightLock } from "@/lib/rate-limit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "payments.approve", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = decidePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Check decision fields", "Provide a valid decision and rejection reason if rejecting.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const result = await withInFlightLock(`decide:${id}`, async () =>
      tewuEngine.decidePayment(
        id,
        auth.session.userId,
        auth.session.role,
        parsed.data.decision,
        parsed.data.note
      )
    );

    if (result.receipt) {
      await dbEnsurePublicReceipt({
        receiptNo: result.receipt.receiptNo,
        publicCode: result.receipt.publicCode,
        amountPesewas: result.receipt.amountPesewas,
        studentEmail: result.payment.studentId,
      });
    } else {
      await dbRecordAuditEvent({
        actorRole: auth.session.role,
        action: `payment.${parsed.data.decision}`,
        objectType: "payment",
        objectId: id,
        summary: `${parsed.data.decision} payment ${id}`,
      });
    }

    return jsonOk(result, "/api/v1/payments/[id]/decide", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/payments/[id]/decide", startedAt);
  }
}
