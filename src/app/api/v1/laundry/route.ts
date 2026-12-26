import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createLaundrySchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  try {
    const items =
      auth.session.role === "student"
        ? tewuEngine.laundryRequests.filter((l) => l.studentId === auth.session.studentId)
        : tewuEngine.laundryRequests;
    return jsonOk(items, "/api/v1/laundry", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/laundry", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "laundry.create_own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "laundry.student_only", "Student profile required", "Only students can create laundry requests."),
        { status: 403 }
      );
    }
    const body = await req.json();
    const parsed = createLaundrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid laundry request", "Enter between 1 and 60 items.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }
    const item = tewuEngine.createLaundry(
      auth.session.studentId,
      parsed.data.itemCount,
      parsed.data.notes
    );
    return jsonOk(item, "/api/v1/laundry", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/laundry", startedAt);
  }
}
