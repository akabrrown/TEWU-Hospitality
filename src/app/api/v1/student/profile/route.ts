import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { updateProfileSchema } from "@/lib/domain/schemas";
import { svcGetStudentProfile, svcUpdateStudentProfile } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    const data = await svcGetStudentProfile(
      auth.session.userId,
      auth.session.studentId,
      req.headers.get("host")
    );
    if (!data) {
      return NextResponse.json(
        createProblem(404, "user.not_found", "Account not found", "Sign in again."),
        { status: 404 }
      );
    }

    return jsonOk(
      {
        ...data,
        sessions: [
          {
            id: auth.session.sessionId,
            device: req.headers.get("user-agent")?.slice(0, 72) ?? "Current Browser",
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
    const updated = await svcUpdateStudentProfile(
      auth.session.studentId,
      auth.session.userId,
      parsed.data,
      req.headers.get("host")
    );
    return jsonOk(updated, "/api/v1/student/profile", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/profile", startedAt);
  }
}
