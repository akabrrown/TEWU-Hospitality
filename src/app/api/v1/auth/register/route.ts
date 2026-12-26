import { NextRequest, NextResponse } from "next/server";
import { registerStudentSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { dbPersistStudentRegistration } from "@/lib/db/repository";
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

    const { user, student } = tewuEngine.registerStudent(parsed.data);
    await dbPersistStudentRegistration({
      fullName: student.fullName,
      email: user.email,
      phone: user.phone,
      passwordHash: user.passwordHash,
      institutionShortOrName: student.institutionName,
      studentNumber: student.studentNumber,
      dateOfBirth: student.dateOfBirth,
      emergencyContactName: student.emergencyContactName,
      emergencyContactPhone: student.emergencyContactPhone,
      policyVersion: tewuEngine.settings.policyVersion,
    });
    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      studentId: student.id,
    });

    const res = NextResponse.json(
      { data: { userId: user.id, studentId: student.id, redirectTo: "/student" } },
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
    return res;
  } catch (err) {
    return handleApiError(err, "/api/v1/auth/register", startedAt);
  }
}
