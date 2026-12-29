import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createBookingSchema } from "@/lib/domain/schemas";
import { svcCreateQuoteRequest, svcListQuotes } from "@/lib/data/service";
import { tewuEngine } from "@/lib/domain/engine";
import { isLiveMode } from "@/lib/runtime/env";
import { createProblem } from "@/lib/format";
import { withInFlightLock } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  try {
    const host = req.headers.get("host");
    const limitParam = req.nextUrl.searchParams.get("limit");
    const offsetParam = req.nextUrl.searchParams.get("offset");
    const pagination = {
      limit: limitParam ? Number.parseInt(limitParam, 10) : undefined,
      offset: offsetParam ? Number.parseInt(offsetParam, 10) : undefined,
    };
    if (auth.session.role === "student") {
      if (!auth.session.studentId) return jsonOk([], "/api/v1/bookings", startedAt);
      const own = await svcListQuotes(auth.session.studentId, host, pagination);
      return jsonOk(own, "/api/v1/bookings", startedAt);
    }
    const all = await svcListQuotes(undefined, host, pagination);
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
        createProblem(403, "booking.student_only", "Student profile required", "Only students can submit requests."),
        { status: 403 }
      );
    }
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Check request details", "Complete all required fields.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const host = req.headers.get("host");
    const lockKey = parsed.data.bedId
      ? `booking-bed:${parsed.data.bedId}`
      : `booking-stu:${auth.session.studentId}`;

    // In live mode, all student submissions route through the Request-for-Quote flow
    if (isLiveMode(host)) {
      const created = await withInFlightLock(lockKey, async () =>
        svcCreateQuoteRequest(
          {
            studentId: auth.session.studentId!,
            userId: auth.session.userId,
            categorySlug: parsed.data.categorySlug,
            floorPreference: parsed.data.floorPreference,
            notes: parsed.data.notes,
          },
          host
        )
      );
      return jsonOk(created, "/api/v1/bookings", startedAt, { status: 201 });
    }

    const booking = await withInFlightLock(lockKey, async () =>
      tewuEngine.submitBooking(
        auth.session.studentId!,
        auth.session.userId,
        parsed.data.categorySlug,
        {
          floorPreference: parsed.data.floorPreference,
          notes: parsed.data.notes,
        },
        parsed.data.bedId || undefined
      )
    );
    return jsonOk(booking, "/api/v1/bookings", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/bookings", startedAt);
  }
}
