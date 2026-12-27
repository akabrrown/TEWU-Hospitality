import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { getPermissionsForRole } from "@/lib/auth/permissions";
import { updateStaffProfileSchema } from "@/lib/domain/schemas";
import { svcGetStaffProfile, svcUpdateStaffProfile } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    const data = await svcGetStaffProfile(
      auth.session.userId,
      auth.session.role,
      req.headers.get("host")
    );
    if (!data) {
      return NextResponse.json(
        createProblem(404, "user.not_found", "Account not found", "Sign in again."),
        { status: 404 }
      );
    }

    const permissions = getPermissionsForRole(data.user.role);

    return jsonOk(
      {
        user: data.user,
        permissions,
        summary: data.summary,
        sessions: [
          {
            id: auth.session.sessionId,
            device: req.headers.get("user-agent")?.slice(0, 72) ?? "Current Browser",
            lastSeenAt: new Date().toISOString(),
            current: true,
            ttlLabel: data.user.role === "student" ? "30-day resident session" : "8-hour staff session",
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

    const updated = await svcUpdateStaffProfile(
      auth.session.userId,
      auth.session.role,
      parsed.data,
      req.headers.get("host")
    );
    return jsonOk(updated, "/api/v1/profile", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/profile", startedAt);
  }
}
