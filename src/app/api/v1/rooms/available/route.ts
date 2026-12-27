import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcGetAvailableRoomsForCategory } from "@/lib/data/service";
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

    const data = await svcGetAvailableRoomsForCategory(
      slug,
      auth.session.studentId,
      req.headers.get("host")
    );
    return jsonOk(data, "/api/v1/rooms/available", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/rooms/available", startedAt);
  }
}
