import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcCheckInAllocation } from "@/lib/data/service";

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
    const alloc = await svcCheckInAllocation(
      id,
      auth.session.userId,
      auth.session.role,
      body.notes ?? "Keys handed over and room condition recorded.",
      req.headers.get("host")
    );
    return jsonOk(alloc, "/api/v1/allocations/[id]/check-in", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/allocations/[id]/check-in", startedAt);
  }
}
