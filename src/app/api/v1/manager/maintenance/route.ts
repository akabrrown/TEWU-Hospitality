import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import {
  updateComplaintStatusSchema,
  updateIncidentStatusSchema,
  updateMaintenanceStatusSchema,
} from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "maintenance.manage");
  if ("error" in auth) return auth.error;

  try {
    const complaints = tewuEngine.complaints.map((c) => {
      const stu = tewuEngine.students.find((s) => s.id === c.studentId);
      const alloc = tewuEngine.allocations.find(
        (a) => a.studentId === c.studentId && (a.status === "active" || a.status === "confirmed")
      );
      return {
        ...c,
        studentName: stu?.fullName ?? "Resident",
        roomNumber: alloc?.roomNumber ?? "—",
      };
    });

    return jsonOk(
      {
        tickets: tewuEngine.maintenanceRequests,
        complaints,
        incidents: tewuEngine.incidents ?? [],
      },
      "/api/v1/manager/maintenance",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/maintenance", startedAt);
  }
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "maintenance.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json()) as {
      kind?: "maintenance" | "complaint" | "incident";
      [key: string]: unknown;
    };

    if (body.kind === "maintenance") {
      const parsed = updateMaintenanceStatusSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid ticket update", "Provide ticketId and status."),
          { status: 400 }
        );
      }
      const ticket = tewuEngine.updateMaintenanceStatus(
        parsed.data.ticketId,
        parsed.data.status,
        auth.session.userId,
        auth.session.role
      );
      return jsonOk(ticket, "/api/v1/manager/maintenance", startedAt);
    }

    if (body.kind === "complaint") {
      const parsed = updateComplaintStatusSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid complaint update", "Provide complaintId and status."),
          { status: 400 }
        );
      }
      const cmp = tewuEngine.updateComplaintStatus(
        parsed.data.complaintId,
        parsed.data.status,
        auth.session.userId,
        auth.session.role
      );
      return jsonOk(cmp, "/api/v1/manager/maintenance", startedAt);
    }

    if (body.kind === "incident") {
      const parsed = updateIncidentStatusSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid incident update", "Provide incidentId and status."),
          { status: 400 }
        );
      }
      const inc = tewuEngine.updateIncidentStatus(
        parsed.data.incidentId,
        parsed.data.status,
        auth.session.userId,
        auth.session.role
      );
      return jsonOk(inc, "/api/v1/manager/maintenance", startedAt);
    }

    return NextResponse.json(
      createProblem(400, "invalid_kind", "Invalid update kind", "Use maintenance, complaint, or incident."),
      { status: 400 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/manager/maintenance", startedAt);
  }
}
