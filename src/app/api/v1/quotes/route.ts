import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createQuoteRequestSchema } from "@/lib/domain/schemas";
import { svcCreateQuoteRequest, svcListQuotes } from "@/lib/data/service";
import { sendPushToUser } from "@/lib/push/web-push";
import { createProblem, formatGhs } from "@/lib/format";
import { withInFlightLock } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  try {
    const host = req.headers.get("host");
    const limitParam = req.nextUrl.searchParams.get("limit");
    const offsetParam = req.nextUrl.searchParams.get("offset");
    const pagination = {
      limit: limitParam ? Number.parseInt(limitParam, 10) : undefined,
      offset: offsetParam ? Number.parseInt(offsetParam, 10) : undefined,
    };
    if (auth.session.role === "student") {
      if (!auth.session.studentId) {
        return jsonOk([], "/api/v1/quotes", startedAt);
      }
      const own = await svcListQuotes(auth.session.studentId, host, pagination);
      return jsonOk(own, "/api/v1/quotes", startedAt);
    }

    if (!["manager", "super_admin", "owner"].includes(auth.session.role)) {
      return NextResponse.json(
        createProblem(403, "auth.forbidden", "Access denied", "Your role cannot view quote requests."),
        { status: 403 }
      );
    }

    const all = await svcListQuotes(undefined, host, pagination);
    return jsonOk(all, "/api/v1/quotes", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "bookings.create_own", true);
  if ("error" in auth) return auth.error;

  try {
    if (!auth.session.studentId) {
      return NextResponse.json(
        createProblem(403, "quote.student_only", "Student profile required", "Sign in as a student to request a quote."),
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createQuoteRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check quote request details",
          "Select a room type, floor preference, and accept the House Rules.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const host = req.headers.get("host");
    const created = await withInFlightLock(`quote:${auth.session.studentId}`, async () =>
      svcCreateQuoteRequest(
        {
          studentId: auth.session.studentId!,
          userId: auth.session.userId,
          categorySlug: parsed.data.categorySlug,
          floorPreference: parsed.data.floorPreference,
          notes: parsed.data.notes,
        },
        host
      )
    );

    if (created.status === "quoted" && created.quotedAmountPesewas) {
      await sendPushToUser(
        auth.session.userId,
        {
          title: `Quote ${created.quoteNo} is ready`,
          body: `Official fee: ${formatGhs(created.quotedAmountPesewas)}. Open your portal to view bank payment details.`,
          url: "/student/apply",
          tag: `quote-${created.quoteNo}`,
        },
        host
      ).catch(() => undefined);
    }

    return jsonOk(created, "/api/v1/quotes", startedAt, { status: 201 });
  } catch (err) {
    return handleApiError(err, "/api/v1/quotes", startedAt);
  }
}
