import { NextRequest, NextResponse } from "next/server";
import { registerStudentSchema } from "@/lib/domain/schemas";
import { svcRegisterStudent } from "@/lib/data/service";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { createProblem } from "@/lib/format";
import { handleApiError, getClientIp } from "@/lib/api-helpers";
import { authLimiter, rateLimitHeaders } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const rl = authLimiter.consume(`register:${getClientIp(req)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      createProblem(429, "auth.rate_limited", "Too many requests", "Please wait before registering again."),
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(400, "validation.failed", "Please check the registration fields", "Some required details are missing or invalid.", parsed.error.flatten().fieldErrors),
        { status: 400 }
      );
    }

    const created = await svcRegisterStudent(parsed.data, req.headers.get("host"));
    const token = signSessionToken({
      userId: created.userId,
      role: "student",
      name: created.name,
      email: created.email,
      studentId: created.studentId,
    });

    const res = NextResponse.json(
      { data: { userId: created.userId, studentId: created.studentId, redirectTo: "/student" } },
      { status: 201 }
    );
    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (err) {
    return handleApiError(err, "/api/v1/auth/register", startedAt);
  }
}
