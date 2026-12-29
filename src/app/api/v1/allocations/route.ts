import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { allocateBedSchema } from "@/lib/domain/schemas";
import { svcAllocateBed } from "@/lib/data/service";
import { resolveUserIdForBooking, sendPushToUser } from "@/lib/push/web-push";
import { createProblem } from "@/lib/format";
import { withInFlightLock } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "allocations.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = allocateBedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid allocation request", "Provide bookingId and bedId.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const host = req.headers.get("host");
    const allocation = await withInFlightLock(`alloc:${parsed.data.bedId}`, async () =>
      svcAllocateBed(
        parsed.data.bookingId,
        parsed.data.bedId,
        auth.session.userId,
        auth.session.role,
        host
      )
    );
    const owner = await resolveUserIdForBooking(parsed.data.bookingId, host).catch(() => null);
    if (owner) {
      await sendPushToUser(
        owner.userId,
        {
          title: "Room & bed assigned!",
          body: `You have been allocated Room ${allocation.roomNumber} (${allocation.bedNumber}). Tap to view your room.`,
          url: "/student/room",
          tag: `alloc-${allocation.id}`,
        },
        host
      ).catch(() => undefined);
    }

    revalidatePath("/");
    revalidatePath("/rooms");
    return jsonOk(allocation, "/api/v1/allocations", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/allocations", startedAt);
  }
}
