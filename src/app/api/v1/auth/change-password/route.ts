import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { changePasswordSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check password requirements",
          "Fix the highlighted password fields and try again.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    tewuEngine.changeUserPassword(
      auth.session.userId,
      auth.session.role,
      parsed.data.currentPassword,
      parsed.data.newPassword
    );

    return jsonOk(
      { changed: true, changedAt: new Date().toISOString() },
      "/api/v1/auth/change-password",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/auth/change-password", startedAt);
  }
}
