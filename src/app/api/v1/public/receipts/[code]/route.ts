import { NextRequest } from "next/server";
import { tewuEngine } from "@/lib/domain/engine";
import { jsonOk } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const startedAt = performance.now();
  const { code } = await context.params;
  const result = tewuEngine.verifyReceiptByCode(code);
  return jsonOk(result, "/api/v1/public/receipts/[code]", startedAt, {
    cacheControl: "public, s-maxage=60, stale-while-revalidate=300",
  });
}
