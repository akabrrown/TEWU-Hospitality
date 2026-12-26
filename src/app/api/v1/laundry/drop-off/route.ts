import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { walkInLaundrySchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "laundry.process");
  if ("error" in auth) return auth.error;

  const residents = tewuEngine.students.map((s) => {
    const alloc = tewuEngine.allocations.find(
      (a) => a.studentId === s.id && (a.status === "active" || a.status === "confirmed")
    );
    return {
      id: s.id,
      fullName: s.fullName,
      roomNumber: alloc?.roomNumber ?? "—",
    };
  });

  return jsonOk({ residents }, "/api/v1/laundry/drop-off", startedAt);
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "laundry.process", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = walkInLaundrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check walk-in drop-off details",
          "Select resident, verified garment count (1–60), and bag tag number.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const rec = tewuEngine.createWalkInLaundry({
      ...parsed.data,
      actorId: auth.session.userId,
      actorRole: auth.session.role,
    });
    return jsonOk(rec, "/api/v1/laundry/drop-off", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/laundry/drop-off", startedAt);
  }
}
