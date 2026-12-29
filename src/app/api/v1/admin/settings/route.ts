import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { updateSystemSettingsSchema } from "@/lib/domain/schemas";
import { svcGetSettings, svcUpdateSystemSettings } from "@/lib/data/service";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.settings");
  if ("error" in auth) return auth.error;

  try {
    const settings = await svcGetSettings(req.headers.get("host"));
    return jsonOk(settings, "/api/v1/admin/settings", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/settings", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "admin.settings", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateSystemSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check system settings",
          "Verify academic year, hold hours, deposit percentage, and visiting hours.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const updated = await svcUpdateSystemSettings(
      parsed.data,
      auth.session.userId,
      auth.session.role,
      req.headers.get("host")
    );
    revalidatePath("/");
    revalidatePath("/rooms");
    return jsonOk(updated, "/api/v1/admin/settings", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/admin/settings", startedAt);
  }
}
