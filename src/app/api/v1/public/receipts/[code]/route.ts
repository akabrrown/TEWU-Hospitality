import { NextRequest, NextResponse } from "next/server";
import { tewuEngine } from "@/lib/domain/engine";
import { dbVerifyReceiptByCode } from "@/lib/db/repository";
import { isLiveMode } from "@/lib/runtime/env";
import { createProblem } from "@/lib/format";
import { getClientIp, jsonOk } from "@/lib/api-helpers";
import { generalLimiter, rateLimitHeaders } from "@/lib/rate-limit";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const startedAt = performance.now();
  const ip = getClientIp(req);
  const rl = generalLimiter.consume(`receipt-verify:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      createProblem(429, "rate_limit.exceeded", "Too many requests", "Please wait a moment before trying again."),
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  const { code } = await context.params;
  const safeCode = (code ?? "").trim().slice(0, 64);
  if (!safeCode) {
    return NextResponse.json(
      createProblem(400, "receipt.code_invalid", "Invalid receipt code", "Provide a valid receipt verification code."),
      { status: 400 }
    );
  }

  const live = isLiveMode(req.headers.get("host"));
  const liveResult = live ? await dbVerifyReceiptByCode(safeCode) : null;
  const result = liveResult ?? (live ? { valid: false as const } : tewuEngine.verifyReceiptByCode(safeCode));
  return jsonOk(result, "/api/v1/public/receipts/[code]", startedAt, {
    cacheControl: "public, s-maxage=60, stale-while-revalidate=300",
  });
}
