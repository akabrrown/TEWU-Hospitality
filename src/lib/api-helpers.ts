import { NextRequest, NextResponse } from "next/server";
import { getServerSession, type SessionPayload } from "@/lib/auth/session";
import { hasPermission, type PermissionKey } from "@/lib/auth/permissions";
import { createProblem } from "@/lib/format";
import { DomainError } from "@/lib/domain/engine";
import {
  generalLimiter,
  mutationLimiter,
  rateLimitHeaders,
  recordRouteMetric,
} from "@/lib/rate-limit";

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "127.0.0.1"
  );
}

export async function requireAuth(
  req: NextRequest,
  permission?: PermissionKey,
  isMutation = false
): Promise<{ session: SessionPayload } | { error: NextResponse }> {
  const ip = getClientIp(req);
  const limiter = isMutation ? mutationLimiter : generalLimiter;
  const rl = limiter.consume(`${req.nextUrl.pathname}:${ip}`);
  if (!rl.allowed) {
    return {
      error: NextResponse.json(
        createProblem(
          429,
          "rate_limit.exceeded",
          "Too many requests",
          "Please wait a moment before trying again."
        ),
        { status: 429, headers: rateLimitHeaders(rl) }
      ),
    };
  }

  const session = await getServerSession();
  if (!session) {
    return {
      error: NextResponse.json(
        createProblem(401, "auth.unauthenticated", "Sign in required", "Please sign in to continue."),
        { status: 401, headers: rateLimitHeaders(rl) }
      ),
    };
  }

  if (permission && !hasPermission(session.role, permission)) {
    return {
      error: NextResponse.json(
        createProblem(
          403,
          "auth.forbidden",
          "Access denied",
          "Your role does not have permission for this action."
        ),
        { status: 403, headers: rateLimitHeaders(rl) }
      ),
    };
  }

  return { session };
}

export function handleApiError(err: unknown, route: string, startedAt: number): NextResponse {
  recordRouteMetric(route, performance.now() - startedAt);
  if (err instanceof DomainError) {
    return NextResponse.json(
      createProblem(err.status, err.code, "Request could not be completed", err.message),
      { status: err.status }
    );
  }
  return NextResponse.json(
    createProblem(
      500,
      "server.internal_error",
      "Unexpected error",
      "Something went wrong on our side. Please try again with the reference code."
    ),
    { status: 500 }
  );
}

export function jsonOk<T>(
  data: T,
  route: string,
  startedAt: number,
  options?: { status?: number; cacheControl?: string }
): NextResponse {
  const dur = Math.max(0.1, performance.now() - startedAt);
  recordRouteMetric(route, dur);
  const headers: Record<string, string> = {
    "Server-Timing": `app;dur=${dur.toFixed(1)}`,
  };
  if (options?.cacheControl) {
    headers["Cache-Control"] = options.cacheControl;
  }
  return NextResponse.json({ data }, { status: options?.status ?? 200, headers });
}
