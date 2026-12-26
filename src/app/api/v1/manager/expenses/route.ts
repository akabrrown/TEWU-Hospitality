import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { recordExpenseSchema, requestRefundSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "expenses.record");
  if ("error" in auth) return auth.error;

  try {
    const approvedPayments = tewuEngine.payments
      .filter((p) => p.decision === "approved")
      .map((p) => {
        const stu = tewuEngine.students.find((s) => s.id === p.studentId);
        return {
          id: p.id,
          invoiceId: p.invoiceId,
          studentName: stu?.fullName ?? "Student",
          amountPesewas: p.amountPesewas,
          method: p.method,
          createdAt: p.createdAt,
        };
      });

    const refunds = tewuEngine.refunds.map((r) => {
      const pay = tewuEngine.payments.find((p) => p.id === r.paymentId);
      const stu = pay ? tewuEngine.students.find((s) => s.id === pay.studentId) : undefined;
      return { ...r, studentName: stu?.fullName ?? "Student" };
    });

    return jsonOk(
      {
        expenses: tewuEngine.expenses,
        refunds,
        approvedPayments,
      },
      "/api/v1/manager/expenses",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/expenses", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "expenses.record", true);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json()) as { kind?: "expense" | "refund"; [key: string]: unknown };

    if (body.kind === "expense") {
      const parsed = recordExpenseSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(
            400,
            "validation.failed",
            "Check expense fields",
            "Provide category, amount, date, and description.",
            parsed.error.flatten().fieldErrors
          ),
          { status: 400 }
        );
      }
      const exp = tewuEngine.recordExpense({
        category: parsed.data.category,
        amountPesewas: Math.round(parsed.data.amountGhs * 100),
        incurredOn: parsed.data.incurredOn,
        description: parsed.data.description,
        recordedBy: auth.session.userId,
        actorRole: auth.session.role,
      });
      return jsonOk(exp, "/api/v1/manager/expenses", startedAt, { status: 201 });
    }

    if (body.kind === "refund") {
      const parsed = requestRefundSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(
            400,
            "validation.failed",
            "Check refund request fields",
            "Select an approved payment, valid refund amount, and justification.",
            parsed.error.flatten().fieldErrors
          ),
          { status: 400 }
        );
      }
      const ref = tewuEngine.requestRefund({
        paymentId: parsed.data.paymentId,
        amountPesewas: Math.round(parsed.data.amountGhs * 100),
        reason: parsed.data.reason,
        requestedBy: auth.session.userId,
        actorRole: auth.session.role,
      });
      return jsonOk(ref, "/api/v1/manager/expenses", startedAt, { status: 201 });
    }

    return NextResponse.json(
      createProblem(400, "invalid_kind", "Invalid kind", "Specify kind as expense or refund."),
      { status: 400 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/expenses", startedAt);
  }
}
