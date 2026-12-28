import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { contactInquirySchema } from "@/lib/domain/schemas";
import { createProblem } from "@/lib/format";
import { mutationLimiter, rateLimitHeaders, recordRouteMetric } from "@/lib/rate-limit";
import { getClientIp, handleApiError } from "@/lib/api-helpers";
import { dbRecordAuditEvent } from "@/lib/db/repository";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  try {
    const rl = mutationLimiter.consume(`contact:${getClientIp(req)}`);
    if (!rl.allowed) {
      return NextResponse.json(
        createProblem(
          429,
          "contact.rate_limited",
          "Too many messages",
          "Please wait a minute before sending another inquiry."
        ),
        { status: 429, headers: rateLimitHeaders(rl) }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        createProblem(400, "request.invalid_json", "Invalid request", "Send valid JSON."),
        { status: 400 }
      );
    }

    const parsed = contactInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Please check the highlighted fields",
          "Some required contact details are missing or invalid.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const referenceId = `INQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    await dbRecordAuditEvent({
      actorRole: "system",
      action: "contact.inquiry_submitted",
      objectType: "inquiry",
      objectId: referenceId,
      summary: `${parsed.data.topic} inquiry received (${referenceId})`,
    });

    recordRouteMetric("/api/v1/contact", performance.now() - startedAt);
    return NextResponse.json(
      {
        data: {
          referenceId,
          receivedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/contact", startedAt);
  }
}
