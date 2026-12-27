import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { getPermissionsForRole } from "@/lib/auth/permissions";
import { updateStaffProfileSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    const user = tewuEngine.users.find((u) => u.id === auth.session.userId);
    if (!user) {
      return NextResponse.json(
        createProblem(404, "user.not_found", "Account not found", "Sign in again."),
        { status: 404 }
      );
    }

    const summary = tewuEngine.getRoleProfileSummary(user.id, user.role);
    const permissions = getPermissionsForRole(user.role);

    return jsonOk(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          mfaEnabled: user.mfaEnabled,
          createdAt: user.createdAt,
        },
        permissions,
        summary,
        sessions: [
          {
            id: auth.session.sessionId,
            device: req.headers.get("user-agent")?.slice(0, 72) ?? "Current Browser",
            lastSeenAt: new Date().toISOString(),
            current: true,
            ttlLabel: user.role === "student" ? "30-day resident session" : "8-hour staff session",
          },
        ],
      },
      "/api/v1/profile",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/profile", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateStaffProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check highlighted profile fields",
          "Enter a valid name and 10-digit Ghana mobile number.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const updated = tewuEngine.updateStaffProfile(auth.session.userId, auth.session.role, parsed.data);
    return jsonOk(
      {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        role: updated.role,
        status: updated.status,
        mfaEnabled: updated.mfaEnabled,
        createdAt: updated.createdAt,
      },
      "/api/v1/profile",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/profile", startedAt);
  }
}
