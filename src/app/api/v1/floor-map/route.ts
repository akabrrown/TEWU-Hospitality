import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { svcGetFloorMap } from "@/lib/data/service";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "rooms.view_all");
  if ("error" in auth) return auth.error;

  try {
    // BR-06: Porters never receive financial/price fields
    const includePrices = auth.session.role !== "porter";
    const data = await svcGetFloorMap(includePrices, req.headers.get("host"));
    return jsonOk(data, "/api/v1/floor-map", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/floor-map", startedAt);
  }
}
