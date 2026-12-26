import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { decideDataRequestSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "privacy.manage");
  if ("error" in auth) return auth.error;

  const consentCounts = tewuEngine.consents.reduce<Record<string, number>>((acc, c) => {
    if (c.accepted) acc[c.documentType] = (acc[c.documentType] ?? 0) + 1;
    return acc;
  }, {});

  return jsonOk(
    {
      requests: tewuEngine.dataRequests,
      consentCounts,
      totalConsents: tewuEngine.consents.length,
    },
    "/api/v1/admin/privacy",
    startedAt
  );
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "privacy.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = decideDataRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check privacy request decision",
          "Provide requestId, status, and an outcome note.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const updated = tewuEngine.decideDataRequest(
      parsed.data.requestId,
      parsed.data.status,
      parsed.data.outcomeNote,
      auth.session.userId,
      auth.session.role
    );
    return jsonOk(updated, "/api/v1/admin/privacy", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/privacy", startedAt);
  }
}
