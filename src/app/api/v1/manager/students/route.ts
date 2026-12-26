import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { verifyDocumentSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "students.manage");
  if ("error" in auth) return auth.error;

  try {
    const students = tewuEngine.students.map((s) => {
      const user = tewuEngine.users.find((u) => u.id === s.userId);
      const alloc = tewuEngine.allocations.find(
        (a) => a.studentId === s.id && (a.status === "active" || a.status === "confirmed" || a.status === "held")
      );
      const invoices = tewuEngine.invoices.filter((i) => i.studentId === s.id);
      const balancePesewas = invoices.reduce(
        (sum, inv) => sum + tewuEngine.getInvoiceBalance(inv.id).balancePesewas,
        0
      );
      const docs = tewuEngine.documents.filter((d) => d.studentId === s.id);

      return {
        id: s.id,
        fullName: s.fullName,
        email: user?.email ?? "—",
        phone: user?.phone ?? "—",
        institutionName: s.institutionName,
        programme: s.programme,
        level: s.level,
        studentNumber: s.studentNumber,
        documentsVerified: s.documentsVerified,
        roomNumber: alloc?.roomNumber ?? "—",
        bedNumber: alloc?.bedNumber ?? "—",
        allocationStatus: alloc?.status ?? "unassigned",
        balancePesewas,
        documents: docs,
      };
    });

    const pendingDocuments = tewuEngine.documents
      .filter((d) => d.verificationStatus === "pending")
      .map((d) => {
        const stu = tewuEngine.students.find((s) => s.id === d.studentId);
        return { ...d, studentName: stu?.fullName ?? "Student" };
      });

    return jsonOk({ students, pendingDocuments }, "/api/v1/manager/students", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/students", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "documents.verify", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = verifyDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check verification input",
          "Provide a valid decision and rejection reason if rejecting.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const doc = tewuEngine.verifyDocument(
      parsed.data.documentId,
      parsed.data.decision,
      auth.session.userId,
      auth.session.role,
      parsed.data.reason
    );
    return jsonOk(doc, "/api/v1/manager/students", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/students", startedAt);
  }
}
