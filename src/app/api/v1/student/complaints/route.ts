import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createComplaintSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    const items =
      auth.session.role === "student"
        ? tewuEngine.complaints.filter((c) => c.studentId === auth.session.studentId)
        : tewuEngine.complaints;
    return jsonOk(items, "/api/v1/student/complaints", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/complaints", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "complaint.student_only", "Student account required", "Only students can lodge complaints."),
        { status: 403 }
      );
    }
    const body = await req.json();
    const parsed = createComplaintSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check complaint fields",
          "Provide a subject and clear description.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }
    const rec = tewuEngine.createComplaint(
      auth.session.studentId,
      auth.session.userId,
      parsed.data.subject,
      parsed.data.description
    );
    return jsonOk(rec, "/api/v1/student/complaints", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/student/complaints", startedAt);
  }
}
