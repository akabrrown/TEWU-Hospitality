import crypto from "node:crypto";

/**
 * Best-effort mirror of TEWU's own `public.users` accounts into Supabase Auth
 * (`auth.users`) so accounts created on the hosted app also appear in the
 * Supabase dashboard under Authentication -> Users.
 *
 * The app continues to authenticate against `public.users.password_hash`
 * (scrypt). Mirroring uses the same UUID as `public.users.id`, so the two
 * records are 1:1 aligned without any extra schema column.
 *
 * This is intentionally non-fatal: if the service role key is missing, the
 * Auth project differs from DATABASE_URL, or Supabase Auth is unavailable,
 * registration/still login still succeeds against PostgreSQL.
 */

export interface SupabaseAuthMirrorInput {
  id: string;
  email: string;
  phone?: string | null;
  /** Only available at registration / password change / successful login. */
  password?: string;
  name?: string;
  role?: string;
}

function getAdminConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  // Never mirror into a different Supabase project than the one DATABASE_URL points to.
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl) {
    try {
      const parsed = new URL(dbUrl);
      const projectRef = new URL(url).hostname.split(".")[0] ?? "";
      const sameProject =
        parsed.hostname.includes(projectRef) ||
        parsed.username.endsWith(`.${projectRef}`) ||
        parsed.hostname === new URL(url).hostname;
      if (!sameProject) {
        console.warn("[supabase-auth] Skipping mirror: NEXT_PUBLIC_SUPABASE_URL and DATABASE_URL target different projects.");
        return null;
      }
    } catch {
      // If DATABASE_URL is not a standard URL, fall through to mirror attempt.
    }
  }
  return { url, key };
}

function toE164GhanaPhone(phone?: string | null): string | undefined {
  const p = phone?.trim();
  if (!p) return undefined;
  if (/^0\d{9}$/.test(p)) return `+233${p.slice(1)}`;
  if (/^\+233\d{9}$/.test(p)) return p;
  return undefined;
}

async function adminFetch(
  cfg: { url: string; key: string },
  path: string,
  method: "POST" | "PUT",
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; error: string | null }> {
  try {
    const res = await fetch(`${cfg.url}/auth/v1/admin${path}`, {
      method,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (res.ok) return { ok: true, status: res.status, error: null };
    const text = await res.text();
    let msg = text.slice(0, 300);
    try {
      const json = JSON.parse(text) as { msg?: string; message?: string; error?: string };
      msg = json.msg ?? json.message ?? json.error ?? msg;
    } catch {
      // keep raw text
    }
    return { ok: false, status: res.status, error: msg };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  }
}

function buildBody(input: SupabaseAuthMirrorInput, password: string): Record<string, unknown> {
  const phone = toE164GhanaPhone(input.phone);
  const metadata: Record<string, string> = {};
  if (input.name) metadata.full_name = input.name;
  if (input.role) metadata.role = input.role;

  return {
    id: input.id,
    email: input.email.trim().toLowerCase(),
    ...(phone ? { phone, phone_confirm: true } : {}),
    email_confirm: true,
    password,
    ...(Object.keys(metadata).length ? { user_metadata: metadata } : {}),
  };
}

/** Create or update the matching `auth.users` record. Never throws. */
export async function mirrorSupabaseAuthUser(input: SupabaseAuthMirrorInput): Promise<void> {
  const cfg = getAdminConfig();
  if (!cfg) return;

  // When no plaintext password is known (backfill of pre-existing accounts),
  // generate an unusable random one. App login still uses public.users.password_hash;
  // on the user's next app login, mirrorSupabaseAuthPassword syncs the real password.
  const password = input.password || crypto.randomBytes(32).toString("hex");
  const body = buildBody(input, password);

  const created = await adminFetch(cfg, "/users", "POST", body);
  if (created.ok) return;

  const alreadyExists =
    created.status === 422 ||
    created.status === 409 ||
    /already (registered|exists)|duplicate key/i.test(created.error ?? "");

  if (alreadyExists) {
    // Without a plaintext password, never overwrite an existing Auth account's password.
    const knownPassword = Boolean(input.password);
    if (!knownPassword) return;
    const updateBody = { ...body };
    delete updateBody.id;
    const updated = await adminFetch(cfg, `/users/${input.id}`, "PUT", updateBody);
    if (updated.ok) return;
    // The email may already be registered under a different Auth UUID; do not alter that account.
    console.warn(`[supabase-auth] Could not update auth user ${input.id}: ${updated.error}`);
    return;
  }

  console.warn(`[supabase-auth] Could not mirror auth user ${input.email}: ${created.error}`);
}

/** Keep the Auth password in sync when a user logs in or changes password. */
export async function mirrorSupabaseAuthPassword(input: SupabaseAuthMirrorInput): Promise<void> {
  await mirrorSupabaseAuthUser(input);
}
