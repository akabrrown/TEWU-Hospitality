import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { createInspectionSchema, createVisitorSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "operations.visitors");
  if ("error" in auth) return auth.error;

  try {
    return jsonOk(
      {
        visitors: tewuEngine.visitors,
        inspections: tewuEngine.inspections,
        residents: tewuEngine.students.map((s) => {
          const alloc = tewuEngine.allocations.find(
            (a) => a.studentId === s.id && (a.status === "active" || a.status === "confirmed")
          );
          return {
            id: s.id,
            fullName: s.fullName,
            institutionName: s.institutionName,
            roomNumber: alloc?.roomNumber ?? "—",
            bedNumber: alloc?.bedNumber ?? "—",
          };
        }),
      },
      "/api/v1/operations",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/operations", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "operations.visitors", true);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json()) as { kind?: "visitor" | "inspection"; [key: string]: unknown };
    if (body.kind === "visitor") {
      const parsed = createVisitorSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Check visitor details", "Enter visitor name, ID type, last 4 characters, and host student.", parsed.error.flatten().fieldErrors),
          { status: 400 }
        );
      }
      const vis = tewuEngine.logVisitor({
        ...parsed.data,
        loggedBy: auth.session.userId,
      });
      return jsonOk(vis, "/api/v1/operations", startedAt, { status: 201 });
    }

    if (body.kind === "inspection") {
      const parsed = createInspectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Check inspection fields", "Provide room number, score (0-100), and notes.", parsed.error.flatten().fieldErrors),
          { status: 400 }
        );
      }
      const ins = tewuEngine.logInspection({
        ...parsed.data,
        inspectorId: auth.session.userId,
      });
      return jsonOk(ins, "/api/v1/operations", startedAt, { status: 201 });
    }

    return NextResponse.json(
      createProblem(400, "operations.invalid_kind", "Invalid operation kind", "Specify kind as 'visitor' or 'inspection'."),
      { status: 400 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/operations", startedAt);
  }
}
