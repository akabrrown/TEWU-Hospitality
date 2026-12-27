import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

const VALID_SLUGS = new Set<RoomCategorySlug>([
  "2-in-1-standard",
  "1-in-1-standard",
  "2-in-1-standard-kitchen",
  "1-in-1-standard-kitchen",
  "2-in-1-big-kitchen",
]);

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "rooms.view_availability");
  if ("error" in auth) return auth.error;

  try {
    const slug = req.nextUrl.searchParams.get("categorySlug") as RoomCategorySlug | null;
    if (!slug || !VALID_SLUGS.has(slug)) {
      return NextResponse.json(
        createProblem(400, "category.invalid", "Invalid room category", "Provide a valid categorySlug query parameter."),
        { status: 400 }
      );
    }

    const student = auth.session.studentId
      ? tewuEngine.students.find((s) => s.id === auth.session.studentId)
      : undefined;
    const rooms = tewuEngine.getAvailableRoomsForCategory(slug, student?.gender);
    return jsonOk(
      {
        allocationMode: tewuEngine.settings.allocationMode,
        studentGender: student?.gender ?? null,
        rooms,
      },
      "/api/v1/rooms/available",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/rooms/available", startedAt);
  }
}
