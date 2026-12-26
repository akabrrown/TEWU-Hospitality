import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createPaymentSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";
import { withInFlightLock } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  try {
    if (auth.session.role === "porter" || auth.session.role === "laundry_staff") {
      return NextResponse.json(
        createProblem(403, "auth.forbidden", "Access denied", "Your role cannot view payment records."),
        { status: 403 }
      );
    }

    const list =
      auth.session.role === "student"
        ? tewuEngine.payments.filter((p) => p.studentId === auth.session.studentId)
        : tewuEngine.payments;

    const enriched = list.map((p) => {
      const stu = tewuEngine.students.find((s) => s.id === p.studentId);
      const inv = tewuEngine.invoices.find((i) => i.id === p.invoiceId);
      const rec = tewuEngine.receipts.find((r) => r.paymentId === p.id);
      const bal = inv ? tewuEngine.getInvoiceBalance(inv.id) : null;
      return {
        ...p,
        studentName: stu?.fullName ?? "Student",
        institutionName: stu?.institutionName ?? "",
        invoiceNo: inv?.invoiceNo ?? "",
        invoiceBalancePesewas: bal?.balancePesewas ?? 0,
        receipt: rec ?? null,
      };
    });

    return jsonOk(enriched, "/api/v1/payments", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/payments", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "payments.create_own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "payment.student_only", "Student profile required", "Sign in as a student to submit a payment."),
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Check payment details", "Enter a valid amount and method.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    // IDOR protection: verify invoice belongs to authenticated student
    const invoice = tewuEngine.invoices.find((i) => i.id === parsed.data.invoiceId);
    if (!invoice || invoice.studentId !== auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "invoice.forbidden", "Invoice not found", "You can only pay your own invoice."),
        { status: 403 }
      );
    }

    const payment = await withInFlightLock(
      `pay:${auth.session.userId}:${parsed.data.idempotencyKey}`,
      async () =>
        tewuEngine.submitPayment({
          invoiceId: parsed.data.invoiceId,
          studentId: auth.session.studentId!,
          amountPesewas: parsed.data.amountPesewas,
          method: parsed.data.method,
          channel: parsed.data.channel,
          recordedBy: auth.session.userId,
          proofReference: parsed.data.proofReference,
          idempotencyKey: parsed.data.idempotencyKey,
        })
    );

    return jsonOk(payment, "/api/v1/payments", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/payments", startedAt);
  }
}
