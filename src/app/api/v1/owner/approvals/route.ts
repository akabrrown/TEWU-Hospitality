import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { ownerDecideExpenseSchema, ownerDecideRefundSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "expenses.approve");
  if ("error" in auth) return auth.error;

  try {
    const refunds = tewuEngine.refunds.map((r) => {
      const pay = tewuEngine.payments.find((p) => p.id === r.paymentId);
      const stu = pay ? tewuEngine.students.find((s) => s.id === pay.studentId) : undefined;
      return { ...r, studentName: stu?.fullName ?? "Student" };
    });

    return jsonOk(
      {
        expenses: tewuEngine.expenses,
        refunds,
      },
      "/api/v1/owner/approvals",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/owner/approvals", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "expenses.approve", true);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json()) as { kind?: "expense" | "refund"; [key: string]: unknown };

    if (body.kind === "expense") {
      const parsed = ownerDecideExpenseSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid expense decision", "Provide expenseId and decision."),
          { status: 400 }
        );
      }
      const exp = tewuEngine.decideExpense(
        parsed.data.expenseId,
        parsed.data.decision,
        auth.session.userId,
        auth.session.role
      );
      return jsonOk(exp, "/api/v1/owner/approvals", startedAt);
    }

    if (body.kind === "refund") {
      const parsed = ownerDecideRefundSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid refund decision", "Provide refundId and decision."),
          { status: 400 }
        );
      }
      const ref = tewuEngine.decideRefund(
        parsed.data.refundId,
        parsed.data.decision,
        auth.session.userId,
        auth.session.role
      );
      return jsonOk(ref, "/api/v1/owner/approvals", startedAt);
    }

    return NextResponse.json(
      createProblem(400, "invalid_kind", "Invalid approval kind", "Specify kind as expense or refund."),
      { status: 400 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/owner/approvals", startedAt);
  }
}
