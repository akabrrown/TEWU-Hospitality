import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createAnnouncementSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.view_all");
  if ("error" in auth) return auth.error;

  return jsonOk(tewuEngine.announcements, "/api/v1/manager/announcements", startedAt);
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.review", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check announcement fields",
          "Provide a title, audience, and message body.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const ann = tewuEngine.publishAnnouncement({
      ...parsed.data,
      actorId: auth.session.userId,
      actorRole: auth.session.role,
    });
    return jsonOk(ann, "/api/v1/manager/announcements", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/announcements", startedAt);
  }
}

export async function DELETE(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.review", true);
  if ("error" in auth) return auth.error;

  try {
    const id = req.nextUrl.searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Missing announcement ID", "Provide an id query parameter."),
        { status: 400 }
      );
    }
    tewuEngine.deleteAnnouncement(id, auth.session.userId, auth.session.role);
    return jsonOk({ deleted: id }, "/api/v1/manager/announcements", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/announcements", startedAt);
  }
}
