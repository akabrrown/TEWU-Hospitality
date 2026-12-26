import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createBookingSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  try {
    if (auth.session.role === "student") {
      const own = tewuEngine.bookings.filter((b) => b.studentId === auth.session.studentId);
      return jsonOk(own, "/api/v1/bookings", startedAt);
    }
    const all = tewuEngine.bookings.map((b) => {
      const stu = tewuEngine.students.find((s) => s.id === b.studentId);
      return {
        ...b,
        studentName: stu?.fullName ?? "Student",
        institutionName: stu?.institutionName ?? "",
        studentNumber: stu?.studentNumber ?? "",
      };
    });
    return jsonOk(all, "/api/v1/bookings", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/bookings", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.create_own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "booking.student_only", "Student profile required", "Only students can submit applications."),
        { status: 403 }
      );
    }
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Check application details", "Complete all required fields.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const booking = tewuEngine.submitBooking(
      auth.session.studentId,
      auth.session.userId,
      parsed.data.categorySlug,
      {
        floorPreference: parsed.data.floorPreference,
        notes: parsed.data.notes,
      }
    );
    return jsonOk(booking, "/api/v1/bookings", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/bookings", startedAt);
  }
}
