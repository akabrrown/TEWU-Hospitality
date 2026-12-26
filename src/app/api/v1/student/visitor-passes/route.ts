import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createVisitorPassSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return jsonOk([], "/api/v1/student/visitor-passes", startedAt);
    }
    const passes = (tewuEngine.visitorPasses ?? []).filter(
      (p) => p.studentId === auth.session.studentId
    );
    return jsonOk(passes, "/api/v1/student/visitor-passes", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/visitor-passes", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "student.only", "Resident account required", "Only residents can issue visitor passes."),
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createVisitorPassSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check visitor pass details",
          "Provide visitor name, valid Ghana phone, purpose, and expected date.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const pass = tewuEngine.createVisitorPass({
      studentId: auth.session.studentId,
      ...parsed.data,
    });
    return jsonOk(pass, "/api/v1/student/visitor-passes", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/student/visitor-passes", startedAt);
  }
}

export async function DELETE(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "student.only", "Resident account required", "Only residents can cancel visitor passes."),
        { status: 403 }
      );
    }
    const passId = req.nextUrl.searchParams.get("id") ?? "";
    if (!passId) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Missing pass ID", "Provide a pass ID to cancel."),
        { status: 400 }
      );
    }
    const cancelled = tewuEngine.cancelVisitorPass(passId, auth.session.studentId);
    return jsonOk(cancelled, "/api/v1/student/visitor-passes", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/visitor-passes", startedAt);
  }
}
