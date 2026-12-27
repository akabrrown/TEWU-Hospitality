import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcRolloverSemester } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.settings", true);
  if ("error" in auth) return auth.error;
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const academicYearLabel = String(body.academicYearLabel ?? "").trim();
    const semesterName = String(body.semesterName ?? "").trim();
    const startsOn = String(body.startsOn ?? "").trim();
    const endsOn = String(body.endsOn ?? "").trim();
    const applicationOpensAt = String(body.applicationOpensAt ?? "").trim();
    const applicationClosesAt = String(body.applicationClosesAt ?? "").trim();
    const closeCurrentBookings = body.closeCurrentBookings !== false;

    if (!academicYearLabel || !semesterName || !startsOn || !endsOn || !applicationOpensAt || !applicationClosesAt) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Missing semester details", "Provide academic year, semester name, dates, and application window."),
        { status: 400 }
      );
    }

    const result = await svcRolloverSemester({
      academicYearLabel,
      semesterName,
      startsOn,
      endsOn,
      applicationOpensAt,
      applicationClosesAt,
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      closeCurrentBookings,
    }, req.headers.get("host"));

    return jsonOk(result, "/api/v1/semesters/rollover", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/semesters/rollover", startedAt);
  }
}
