import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { tewuEngine } from "@/lib/domain/engine";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "checkin.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { notes?: string };
    const alloc = tewuEngine.checkOutAllocation(
      id,
      auth.session.userId,
      auth.session.role,
      body.notes?.trim() || "Room keys returned and checkout inspection completed."
    );
    return jsonOk(alloc, "/api/v1/allocations/[id]/check-out", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/allocations/[id]/check-out", startedAt);
  }
}
