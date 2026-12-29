import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { verifyDocumentSchema } from "@/lib/domain/schemas";
import { svcListManagerStudents, svcVerifyDocument } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "students.manage");
  if ("error" in auth) return auth.error;

  try {
    const limitParam = req.nextUrl.searchParams.get("limit");
    const offsetParam = req.nextUrl.searchParams.get("offset");
    const data = await svcListManagerStudents(req.headers.get("host"), {
      limit: limitParam ? Number.parseInt(limitParam, 10) : undefined,
      offset: offsetParam ? Number.parseInt(offsetParam, 10) : undefined,
    });
    return jsonOk(data, "/api/v1/manager/students", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/students", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "documents.verify", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = verifyDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check verification input",
          "Provide a valid decision and rejection reason if rejecting.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const doc = await svcVerifyDocument(
      parsed.data.documentId,
      parsed.data.decision,
      auth.session.userId,
      auth.session.role,
      parsed.data.reason,
      req.headers.get("host")
    );
    return jsonOk(doc, "/api/v1/manager/students", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/students", startedAt);
  }
}
