import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createStaffUserSchema, updateUserAccountSchema } from "@/lib/domain/schemas";
import { svcCreateStaffUser, svcListUsers, svcUpdateUserAccount } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.users");
  if ("error" in auth) return auth.error;

  try {
    const users = await svcListUsers(req.headers.get("host"));
    return jsonOk({ users, currentUserId: auth.session.userId }, "/api/v1/admin/users", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/users", startedAt);
  }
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

    const user = await svcCreateStaffUser(
      {
        ...parsed.data,
        actorId: auth.session.userId,
        actorRole: auth.session.role,
      },
      req.headers.get("host")
    );
    return jsonOk(user, "/api/v1/admin/users", startedAt, { status: 201 });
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

    const updated = await svcUpdateUserAccount(
      {
        ...parsed.data,
        actorId: auth.session.userId,
        actorRole: auth.session.role,
      },
      req.headers.get("host")
    );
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
