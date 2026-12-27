import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/lib/domain/schemas";
import { svcAuthenticate } from "@/lib/data/service";
import {
  SESSION_COOKIE_NAME,
  checkLockout,
  clearFailedLogins,
  recordFailedLogin,
  signSessionToken,
} from "@/lib/auth/session";
import { getRoleHomePath } from "@/lib/auth/permissions";
import { createProblem } from "@/lib/format";
import { authLimiter, rateLimitHeaders, recordRouteMetric } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const ip = getClientIp(req);
  const rl = authLimiter.consume(`login:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      createProblem(429, "auth.rate_limited", "Too many sign-in attempts", "Please wait one minute and try again."),
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      createProblem(400, "request.invalid_json", "Invalid request", "Send valid JSON."),
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      createProblem(400, "validation.failed", "Check your sign-in details", "Enter a valid email/phone and password.", parsed.error.flatten().fieldErrors),
      { status: 400 }
    );
  }

  const identifier = parsed.data.identifier.toLowerCase().trim();
  const lock = checkLockout(identifier);
  if (lock.locked) {
    return NextResponse.json(
      createProblem(
        423,
        "auth.account_locked",
        "Account temporarily locked",
        `Too many failed attempts. Try again in ${Math.ceil(lock.retryAfterSec / 60)} minutes.`
      ),
      { status: 423 }
    );
  }

  let user: Awaited<ReturnType<typeof svcAuthenticate>>;
  try {
    user = await svcAuthenticate(parsed.data.identifier, parsed.data.password, req.headers.get("host"));
  } catch {
    return NextResponse.json(
      createProblem(503, "auth.service_unavailable", "Sign-in temporarily unavailable", "Unable to reach the account database. Please try again shortly."),
      { status: 503 }
    );
  }
  if (!user) {
    recordFailedLogin(identifier);
    recordRouteMetric("/api/v1/auth/login", performance.now() - startedAt);
    return NextResponse.json(
      createProblem(401, "auth.invalid_credentials", "Invalid credentials", "Email/phone or password did not match."),
      { status: 401 }
    );
  }

  clearFailedLogins(identifier);
  const token = signSessionToken({
    userId: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    studentId: user.studentId,
  });

  const res = NextResponse.json({
    data: {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      redirectTo: getRoleHomePath(user.role),
    },
  });

  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: user.role === "student" ? 60 * 60 * 24 * 30 : 60 * 60 * 8,
  });

  recordRouteMetric("/api/v1/auth/login", performance.now() - startedAt);
  return res;
}
