import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import {
  deletePushSubscription,
  pushSubscriptionSchema,
  savePushSubscription,
} from "@/lib/push/web-push";
import { createProblem } from "@/lib/format";

export const runtime = "nodejs";

const deleteSchema = z.object({
  endpoint: z.string().url().max(2048),
});

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, undefined, true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = pushSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Invalid push subscription",
          "Provide a valid HTTPS push subscription.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    await savePushSubscription(
      auth.session.userId,
      parsed.data,
      req.headers.get("user-agent"),
      req.headers.get("host")
    );
    return jsonOk({ subscribed: true }, "/api/v1/push/subscribe", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/push/subscribe", startedAt);
  }
}

export async function DELETE(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, undefined, true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Invalid endpoint", "Provide the subscription endpoint to remove."),
        { status: 400 }
      );
    }

    await deletePushSubscription(
      auth.session.userId,
      parsed.data.endpoint,
      req.headers.get("host")
    );
    return jsonOk({ subscribed: false }, "/api/v1/push/subscribe", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/push/subscribe", startedAt);
  }
}
