import { NextRequest, NextResponse } from "next/server";
import { verifyPaystackSignature } from "@/lib/payments/paystack";
import { tewuEngine } from "@/lib/domain/engine";
import { dbRecordAuditEvent } from "@/lib/db/repository";
import { getDbPool } from "@/lib/db/pool";
import { createProblem } from "@/lib/format";
import { recordRouteMetric } from "@/lib/rate-limit";

interface PaystackEventBody {
  event?: string;
  data?: {
    id?: number | string;
    reference?: string;
    amount?: number;
    status?: string;
  };
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");
  const secret = process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY;

  if (!verifyPaystackSignature(rawBody, signature, secret)) {
    recordRouteMetric("/api/v1/webhooks/paystack", performance.now() - startedAt);
    return NextResponse.json(
      createProblem(
        401,
        "webhook.invalid_signature",
        "Invalid webhook signature",
        "Paystack HMAC-SHA512 signature verification failed."
      ),
      { status: 401 }
    );
  }

  let payload: PaystackEventBody;
  try {
    payload = JSON.parse(rawBody) as PaystackEventBody;
  } catch {
    return NextResponse.json(
      createProblem(400, "webhook.invalid_json", "Invalid JSON", "Malformed webhook payload."),
      { status: 400 }
    );
  }

  const eventType = payload.event ?? "unknown";
  const ref = payload.data?.reference;
  const eventId = `${eventType}:${payload.data?.id ?? ref ?? "none"}`;

  // Deduplicate webhook events (store once, process once)
  if (tewuEngine.webhookEvents.has(eventId)) {
    return NextResponse.json({ data: { deduplicated: true, eventId } });
  }
  tewuEngine.webhookEvents.add(eventId);

  // Persist raw event to Supabase payment_events when live DB is connected
  const pool = getDbPool();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO payment_events (provider, event_id, event_type, payload, processed_at)
         VALUES ('paystack', $1, $2, $3::jsonb, now())
         ON CONFLICT (provider, event_id) DO NOTHING`,
        [eventId, eventType, rawBody]
      );
    } catch {
      // Non-blocking fallback
    }
  }

  if (eventType === "charge.success" && ref) {
    const payment = tewuEngine.payments.find((p) => p.gatewayReference === ref);
    if (payment && payment.gatewayStatus !== "confirmed") {
      // BR-04: Gateway confirms funds, but decision stays 'pending' for management approval
      payment.gatewayStatus = "confirmed";
      await dbRecordAuditEvent({
        actorRole: "system",
        action: "payment.gateway_confirmed",
        objectType: "payment",
        objectId: payment.id,
        summary: `Paystack confirmed ${ref} (${payment.amountPesewas} pesewas); queued for management approval`,
      });
    }
  }

  recordRouteMetric("/api/v1/webhooks/paystack", performance.now() - startedAt);
  return NextResponse.json({ data: { received: true, eventId } });
}
