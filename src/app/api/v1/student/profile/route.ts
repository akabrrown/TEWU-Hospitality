import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { updateProfileSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    const user = tewuEngine.users.find((u) => u.id === auth.session.userId);
    const student = tewuEngine.students.find((s) => s.id === auth.session.studentId);
    return jsonOk(
      {
        email: user?.email ?? auth.session.email,
        phone: user?.phone ?? "",
        student: student ?? null,
        sessions: [
          {
            id: auth.session.sessionId,
            device: req.headers.get("user-agent")?.slice(0, 60) ?? "Current Browser",
            lastSeenAt: new Date().toISOString(),
            current: true,
          },
        ],
      },
      "/api/v1/student/profile",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/student/profile", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "profile.student_only", "Student profile required", "Sign in as a student."),
        { status: 403 }
      );
    }
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check highlighted profile fields",
          "Enter valid Ghana phone numbers and contact names.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }
    const updated = tewuEngine.updateStudentProfile(
      auth.session.studentId,
      auth.session.userId,
      parsed.data
    );
    return jsonOk(updated, "/api/v1/student/profile", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/profile", startedAt);
  }
}
