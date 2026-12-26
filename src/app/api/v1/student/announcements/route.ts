import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { tewuEngine } from "@/lib/domain/engine";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own");
  if ("error" in auth) return auth.error;

  try {
    const notifications = tewuEngine.notifications.filter(
      (n) => n.userId === auth.session.userId
    );
    const prefs = tewuEngine.getNotificationPrefs(auth.session.userId);
    return jsonOk(
      {
        announcements: tewuEngine.announcements,
        notifications,
        prefs,
      },
      "/api/v1/student/announcements",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/student/announcements", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "profile.own", true);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json()) as {
      notificationId?: string;
      prefs?: { email: boolean; sms: boolean; inApp: boolean };
    };
    if (body.notificationId) {
      const updated = tewuEngine.markNotificationRead(
        body.notificationId,
        auth.session.userId
      );
      return jsonOk(updated, "/api/v1/student/announcements", startedAt);
    }
    if (body.prefs) {
      const updated = tewuEngine.updateNotificationPrefs(auth.session.userId, {
        email: Boolean(body.prefs.email),
        sms: Boolean(body.prefs.sms),
        inApp: Boolean(body.prefs.inApp),
      });
      return jsonOk(updated, "/api/v1/student/announcements", startedAt);
    }
    return jsonOk({ ok: true }, "/api/v1/student/announcements", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/student/announcements", startedAt);
  }
}
