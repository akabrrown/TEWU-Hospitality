import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createStaffUserSchema, updateUserAccountSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.users");
  if ("error" in auth) return auth.error;

  const users = tewuEngine.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    mfaEnabled: u.mfaEnabled,
    createdAt: u.createdAt,
  }));

  return jsonOk({ users, currentUserId: auth.session.userId }, "/api/v1/admin/users", startedAt);
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.users", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createStaffUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check staff account details",
          "Provide name, email, valid Ghana phone, role, and 8+ character password.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const user = tewuEngine.createStaffUser({
      ...parsed.data,
      actorId: auth.session.userId,
      actorRole: auth.session.role,
    });
    return jsonOk(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
      "/api/v1/admin/users",
      startedAt,
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/users", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.users", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateUserAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid account update", "Provide userId and valid status or role."),
        { status: 400 }
      );
    }

    const updated = tewuEngine.updateUserAccount({
      ...parsed.data,
      actorId: auth.session.userId,
      actorRole: auth.session.role,
    });
    return jsonOk(
      {
        id: updated.id,
        name: updated.name,
        role: updated.role,
        status: updated.status,
      },
      "/api/v1/admin/users",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/users", startedAt);
  }
}
