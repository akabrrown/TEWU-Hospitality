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
  const ref = typeof payload.data?.reference === "string" ? payload.data.reference.trim() : "";
  const eventId = `${eventType}:${payload.data?.id ?? ref ?? "none"}`;

  // Persist raw event first when live DB is connected; DB uniqueness is the durable dedupe.
  const pool = getDbPool();
  let insertedEvent = true;
  if (pool) {
    try {
      const ins = await pool.query(
        `INSERT INTO payment_events (provider, event_id, event_type, payload, processed_at)
         VALUES ('paystack', $1, $2, $3::jsonb, now())
         ON CONFLICT (provider, event_id) DO NOTHING
         RETURNING event_id`,
        [eventId, eventType, rawBody]
      );
      insertedEvent = (ins.rowCount ?? 0) > 0;
    } catch {
      // Non-blocking fallback to in-memory dedupe below.
    }
  }

  // In-memory dedupe (local/dev or DB unavailable). If DB recorded the event already, treat as duplicate.
  if (!insertedEvent || tewuEngine.webhookEvents.has(eventId)) {
    return NextResponse.json({ data: { deduplicated: true, eventId } });
  }
  tewuEngine.webhookEvents.add(eventId);

  if (eventType === "charge.success" && ref && payload.data?.status === "success") {
    // Live DB: confirm gateway status only; management decision remains pending (BR-04).
    if (pool) {
      try {
        const updated = await pool.query<{ id: string; amount_pesewas: number }>(
          `UPDATE payments
             SET gateway_status = 'confirmed', updated_at = now()
           WHERE gateway_reference = $1
             AND gateway_status <> 'confirmed'
           RETURNING id, amount_pesewas`,
          [ref]
        );
        const row = updated.rows[0];
        if (row) {
          const amountPesewas = typeof payload.data?.amount === "number" ? payload.data.amount : row.amount_pesewas;
          await dbRecordAuditEvent({
            actorRole: "system",
            action: "payment.gateway_confirmed",
            objectType: "payment",
            objectId: row.id,
            summary: `Paystack confirmed ${ref} (${amountPesewas} pesewas); queued for management approval`,
          });
        }
      } catch {
        // Do not fail webhook ack after signature verification; Paystack will retry.
      }
    }

    // Local/in-memory fallback.
    const payment = tewuEngine.payments.find((p) => p.gatewayReference === ref);
    if (payment && payment.gatewayStatus !== "confirmed") {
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
