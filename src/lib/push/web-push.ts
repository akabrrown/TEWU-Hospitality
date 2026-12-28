import * as webpush from "web-push";
import { z } from "zod";
import { getDbPool } from "@/lib/db/pool";
import { isLiveMode } from "@/lib/runtime/env";

export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .url("Invalid push endpoint URL")
    .max(2048)
    .refine((u) => u.startsWith("https://"), "Push endpoint must use HTTPS"),
  keys: z.object({
    p256dh: z.string().min(16).max(512),
    auth: z.string().min(8).max(256),
  }),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export interface PushNotificationPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

interface StoredSub {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

// Local-dev in-memory fallback (isolated from live Supabase)
const globalForPush = globalThis as unknown as { __tewuLocalPushSubs?: Map<string, StoredSub> };
function getLocalSubs(): Map<string, StoredSub> {
  if (!globalForPush.__tewuLocalPushSubs) {
    globalForPush.__tewuLocalPushSubs = new Map();
  }
  return globalForPush.__tewuLocalPushSubs;
}

export function getPublicVapidKey(): string | null {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  return key && key.length > 20 ? key : null;
}

function configureWebPush(): boolean {
  const publicKey = getPublicVapidKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://tewuhospitality.vercel.app";

  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export function isPushConfigured(): boolean {
  return Boolean(getPublicVapidKey() && process.env.VAPID_PRIVATE_KEY?.trim());
}

export async function savePushSubscription(
  userId: string,
  sub: PushSubscriptionInput,
  userAgent?: string | null,
  host?: string | null
): Promise<void> {
  if (isLiveMode(host)) {
    const pool = getDbPool();
    if (!pool) return;
    await pool.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (endpoint) DO UPDATE
         SET user_id = EXCLUDED.user_id,
             p256dh = EXCLUDED.p256dh,
             auth = EXCLUDED.auth,
             user_agent = EXCLUDED.user_agent,
             updated_at = now()`,
      [userId, sub.endpoint, sub.keys.p256dh, sub.keys.auth, userAgent?.slice(0, 200) ?? null]
    );
    return;
  }

  getLocalSubs().set(sub.endpoint, {
    userId,
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
  });
}

export async function deletePushSubscription(
  userId: string,
  endpoint: string,
  host?: string | null
): Promise<void> {
  if (isLiveMode(host)) {
    const pool = getDbPool();
    if (!pool) return;
    await pool.query(
      `DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2`,
      [userId, endpoint]
    );
    return;
  }

  const map = getLocalSubs();
  const existing = map.get(endpoint);
  if (existing && existing.userId === userId) {
    map.delete(endpoint);
  }
}

export async function sendPushToUser(
  userId: string,
  payload: PushNotificationPayload,
  host?: string | null
): Promise<{ sent: number; removed: number }> {
  if (!configureWebPush()) {
    return { sent: 0, removed: 0 };
  }

  let subs: StoredSub[] = [];
  if (isLiveMode(host)) {
    const pool = getDbPool();
    if (!pool) return { sent: 0, removed: 0 };
    const res = await pool.query<{ endpoint: string; p256dh: string; auth: string }>(
      `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1`,
      [userId]
    );
    subs = res.rows.map((r) => ({ userId, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }));
  } else {
    subs = Array.from(getLocalSubs().values()).filter((s) => s.userId === userId);
  }

  if (subs.length === 0) return { sent: 0, removed: 0 };

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url.startsWith("/") ? payload.url : "/student/apply",
    tag: payload.tag ?? "tewu-quote-update",
  });

  let sent = 0;
  let removed = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
          { TTL: 86_400 }
        );
        sent += 1;
      } catch (err) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscription(userId, s.endpoint, host);
          removed += 1;
        } else {
          console.error("[push] delivery failed", { statusCode });
        }
      }
    })
  );

  return { sent, removed };
}

/**
 * Helper to resolve the owning user_id for a booking_id so quote/allocation endpoints
 * can notify the student without leaking user IDs to clients.
 */
export async function resolveUserIdForBooking(
  bookingId: string,
  host?: string | null
): Promise<{ userId: string; quoteNo: string } | null> {
  if (isLiveMode(host)) {
    const pool = getDbPool();
    if (!pool) return null;
    const res = await pool.query<{ user_id: string; quote_no: string | null; booking_no: string }>(
      `SELECT s.user_id, bk.quote_no, bk.booking_no
       FROM bookings bk
       JOIN students s ON s.id = bk.student_id
       WHERE bk.id = $1
       LIMIT 1`,
      [bookingId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return { userId: row.user_id, quoteNo: row.quote_no ?? row.booking_no };
  }

  const { tewuEngine } = await import("@/lib/domain/engine");
  const bk = tewuEngine.bookings.find((b) => b.id === bookingId);
  if (!bk) return null;
  const stu = tewuEngine.students.find((s) => s.id === bk.studentId);
  if (!stu) return null;
  return { userId: stu.userId, quoteNo: bk.quoteNo ?? bk.bookingNo };
}
