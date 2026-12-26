import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { uploadDocumentSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return jsonOk([], "/api/v1/student/documents", startedAt);
    }
    const docs = tewuEngine.documents.filter((d) => d.studentId === auth.session.studentId);
    return jsonOk(docs, "/api/v1/student/documents", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/documents", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "document.student_only", "Student account required", "Sign in as a student to upload documents."),
        { status: 403 }
      );
    }
    const body = await req.json();
    const parsed = uploadDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Invalid document upload",
          "Upload a PDF, JPG, PNG, or WebP file under 5 MB.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }
    const doc = tewuEngine.uploadStudentDocument({
      studentId: auth.session.studentId,
      userId: auth.session.userId,
      ...parsed.data,
    });
    return jsonOk(doc, "/api/v1/student/documents", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/student/documents", startedAt);
  }
}
