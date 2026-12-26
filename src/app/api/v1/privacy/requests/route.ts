import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createDataRequestSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "privacy.own");
  if ("error" in auth) return auth.error;

  try {
    const isAdmin = auth.session.role === "super_admin" || auth.session.role === "manager";
    const requests = isAdmin
      ? tewuEngine.dataRequests
      : tewuEngine.dataRequests.filter((r) => r.userId === auth.session.userId);
    const consents = tewuEngine.consents.filter((c) => c.userId === auth.session.userId);
    return jsonOk({ requests, consents }, "/api/v1/privacy/requests", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/privacy/requests", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "privacy.own", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createDataRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid privacy request", "Select a valid request type.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }
    const rec = tewuEngine.createDataRequest(
      auth.session.userId,
      auth.session.name,
      parsed.data.requestType,
      parsed.data.note
    );
    return jsonOk(rec, "/api/v1/privacy/requests", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/privacy/requests", startedAt);
  }
}
