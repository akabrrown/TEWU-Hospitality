import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { hasPermission } from "@/lib/auth/permissions";
import { updateBookingPeriodSchema } from "@/lib/domain/schemas";
import { svcGetSettings, svcUpdateBookingPeriod } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  try {
    const s = await svcGetSettings(req.headers.get("host"));
    return jsonOk(
      { activeAcademicYear: s.activeAcademicYear, activeSemesterName: s.activeSemesterName },
      "/api/v1/settings/booking-period",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/settings/booking-period", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, undefined, true);
  if ("error" in auth) return auth.error;

  const canManage =
    hasPermission(auth.session.role, "bookings.review") ||
    hasPermission(auth.session.role, "admin.settings");
  if (!canManage) {
    return NextResponse.json(
      createProblem(
        403,
        "auth.forbidden",
        "Manager or Super Admin required",
        "Only Managers and Super Admins can change the active booking period."
      ),
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateBookingPeriodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check booking period fields",
          "Enter a valid academic year and semester banner label.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const updated = await svcUpdateBookingPeriod(
      parsed.data,
      auth.session.userId,
      auth.session.role,
      req.headers.get("host")
    );
    revalidatePath("/");
    revalidatePath("/rooms");
    revalidatePath("/register");

    return jsonOk(updated, "/api/v1/settings/booking-period", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/settings/booking-period", startedAt);
  }
}
