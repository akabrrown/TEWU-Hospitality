import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { addLaundryChargeSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "invoices.laundry_lines");
  if ("error" in auth) return auth.error;

  const residents = tewuEngine.students
    .filter((s) => tewuEngine.invoices.some((i) => i.studentId === s.id))
    .map((s) => {
      const alloc = tewuEngine.allocations.find(
        (a) => a.studentId === s.id && (a.status === "active" || a.status === "confirmed")
      );
      return {
        id: s.id,
        fullName: s.fullName,
        roomNumber: alloc?.roomNumber ?? "—",
      };
    });

  // Strictly scoped to laundry add-on lines only (never exposes full student balances)
  const laundryLines = tewuEngine.invoices.flatMap((inv) => {
    const stu = tewuEngine.students.find((s) => s.id === inv.studentId);
    const alloc = tewuEngine.allocations.find(
      (a) => a.studentId === inv.studentId && (a.status === "active" || a.status === "confirmed")
    );
    return inv.lines
      .filter((l) => l.kind === "laundry")
      .map((l) => ({
        id: l.id,
        invoiceNo: inv.invoiceNo,
        studentName: stu?.fullName ?? "Resident",
        roomNumber: alloc?.roomNumber ?? "—",
        description: l.description,
        amountPesewas: l.amountPesewas,
        createdAt: l.createdAt,
      }));
  });

  laundryLines.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return jsonOk({ residents, laundryLines }, "/api/v1/laundry/billing", startedAt);
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "invoices.laundry_lines", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = addLaundryChargeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check add-on billing details",
          "Select resident, service type, and amount (GH₵ 5–500).",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const description = parsed.data.note
      ? `${parsed.data.service} — ${parsed.data.note}`
      : parsed.data.service;

    const result = tewuEngine.addLaundryInvoiceLine({
      studentId: parsed.data.studentId,
      description,
      amountPesewas: Math.round(parsed.data.amountGhs * 100),
      actorId: auth.session.userId,
      actorRole: auth.session.role,
    });
    return jsonOk(result, "/api/v1/laundry/billing", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/laundry/billing", startedAt);
  }
}
