import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import {
  checkOutVisitorSchema,
  createIncidentSchema,
  createInspectionSchema,
  createVisitorSchema,
  updateIncidentStatusSchema,
} from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { getCategoryBySlug } from "@/lib/data/tewu-rooms";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "operations.visitors");
  if ("error" in auth) return auth.error;

  try {
    // Strictly non-financial resident directory for Porter / Ops (BR-02)
    const residents = tewuEngine.students.map((s) => {
      const user = tewuEngine.users.find((u) => u.id === s.userId);
      const alloc = tewuEngine.allocations.find(
        (a) =>
          a.studentId === s.id &&
          (a.status === "active" || a.status === "confirmed" || a.status === "held")
      );
      const room = alloc ? tewuEngine.rooms.find((r) => r.roomNumber === alloc.roomNumber) : undefined;
      return {
        id: s.id,
        fullName: s.fullName,
        institutionName: s.institutionName,
        programme: s.programme,
        level: s.level,
        phone: user?.phone ?? "—",
        emergencyContactName: s.emergencyContactName,
        emergencyContactPhone: s.emergencyContactPhone,
        allocationId: alloc?.id ?? null,
        allocationStatus: alloc?.status ?? "unassigned",
        roomNumber: alloc?.roomNumber ?? "—",
        bedNumber: alloc?.bedNumber ?? "—",
        floor: room?.floor ?? "—",
        categoryName: room ? getCategoryBySlug(room.categorySlug)?.name ?? room.categorySlug : "—",
        checkedInAt: alloc?.checkedInAt ?? null,
        checkinKeysIssued: alloc?.checkinKeysIssued ?? false,
      };
    });

    const checkInQueue = tewuEngine.allocations
      .filter((a) => a.status === "confirmed")
      .map((a) => {
        const stu = tewuEngine.students.find((s) => s.id === a.studentId);
        const user = stu ? tewuEngine.users.find((u) => u.id === stu.userId) : undefined;
        const room = tewuEngine.rooms.find((r) => r.roomNumber === a.roomNumber);
        return {
          allocationId: a.id,
          studentId: a.studentId,
          studentName: stu?.fullName ?? "Resident",
          institutionName: stu?.institutionName ?? "—",
          phone: user?.phone ?? "—",
          roomNumber: a.roomNumber,
          bedNumber: a.bedNumber,
          floor: room?.floor ?? "—",
          categoryName: room ? getCategoryBySlug(room.categorySlug)?.name ?? room.categorySlug : "—",
          startsOn: a.startsOn,
        };
      });

    const activeStays = tewuEngine.allocations
      .filter((a) => a.status === "active")
      .map((a) => {
        const stu = tewuEngine.students.find((s) => s.id === a.studentId);
        const room = tewuEngine.rooms.find((r) => r.roomNumber === a.roomNumber);
        return {
          allocationId: a.id,
          studentId: a.studentId,
          studentName: stu?.fullName ?? "Resident",
          institutionName: stu?.institutionName ?? "—",
          roomNumber: a.roomNumber,
          bedNumber: a.bedNumber,
          floor: room?.floor ?? "—",
          checkedInAt: a.checkedInAt ?? null,
          checkinNotes: a.checkinNotes ?? "",
        };
      });

    const rooms = tewuEngine.rooms.map((r) => ({
      roomNumber: r.roomNumber,
      floor: r.floor,
      categoryName: getCategoryBySlug(r.categorySlug)?.name ?? r.categorySlug,
    }));

    const incidentsList = tewuEngine.incidents ?? [];
    const visitorsList = tewuEngine.visitors ?? [];
    const inspectionsList = tewuEngine.inspections ?? [];
    const activePasses = (tewuEngine.visitorPasses ?? []).filter((p) => p.status === "active");

    return jsonOk(
      {
        visitors: visitorsList,
        activePasses,
        inspections: inspectionsList,
        incidents: incidentsList,
        residents,
        checkInQueue,
        activeStays,
        rooms,
        stats: {
          checkedInCount: activeStays.length,
          pendingCheckIns: checkInQueue.length,
          activeVisitors: visitorsList.filter((v) => !v.timeOut).length,
          inspectionsCount: inspectionsList.length,
          openIncidents: incidentsList.filter((i) => i.status !== "resolved").length,
          openMaintenance: tewuEngine.maintenanceRequests.filter(
            (m) => m.status === "open" || m.status === "in_progress"
          ).length,
        },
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
    const body = (await req.json()) as {
      kind?:
        | "visitor"
        | "visitor_checkout"
        | "lookup_pass"
        | "inspection"
        | "incident"
        | "incident_status";
      [key: string]: unknown;
    };

    if (body.kind === "lookup_pass") {
      const code = typeof body.passCode === "string" ? body.passCode : "";
      if (code.replace(/\D/g, "").length !== 6) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid pass code", "Enter the 6-digit Visitor Pass code."),
          { status: 400 }
        );
      }
      const pass = tewuEngine.lookupVisitorPass(code);
      return jsonOk(pass, "/api/v1/operations", startedAt);
    }

    if (body.kind === "visitor") {
      const parsed = createVisitorSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(
            400,
            "validation.failed",
            "Check visitor details",
            "Enter visitor name, ID type, last 4 characters, and host resident.",
            parsed.error.flatten().fieldErrors
          ),
          { status: 400 }
        );
      }
      const vis = tewuEngine.logVisitor({
        ...parsed.data,
        loggedBy: auth.session.userId,
      });
      return jsonOk(vis, "/api/v1/operations", startedAt, { status: 201 });
    }

    if (body.kind === "visitor_checkout") {
      const parsed = checkOutVisitorSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(400, "validation.failed", "Invalid visitor ID", "Provide a valid visitorId."),
          { status: 400 }
        );
      }
      const vis = tewuEngine.checkOutVisitor(
        parsed.data.visitorId,
        auth.session.userId,
        auth.session.role,
        parsed.data.tagReturned
      );
      return jsonOk(vis, "/api/v1/operations", startedAt);
    }

    if (body.kind === "inspection") {
      const parsed = createInspectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(
            400,
            "validation.failed",
            "Check inspection fields",
            "Provide room number, score (0-100), and findings.",
            parsed.error.flatten().fieldErrors
          ),
          { status: 400 }
        );
      }
      const ins = tewuEngine.logInspection({
        ...parsed.data,
        inspectorId: auth.session.userId,
        inspectorName: auth.session.name,
      });
      return jsonOk(ins, "/api/v1/operations", startedAt, { status: 201 });
    }

    if (body.kind === "incident") {
      const parsed = createIncidentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          createProblem(
            400,
            "validation.failed",
            "Check incident details",
            "Complete category, severity, location, description, and action taken.",
            parsed.error.flatten().fieldErrors
          ),
          { status: 400 }
        );
      }
      const inc = tewuEngine.logIncident({
        ...parsed.data,
        reportedBy: auth.session.userId,
        reporterName: auth.session.name,
      });
      return jsonOk(inc, "/api/v1/operations", startedAt, { status: 201 });
    }

    if (body.kind === "incident_status") {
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
      return jsonOk(inc, "/api/v1/operations", startedAt);
    }

    return NextResponse.json(
      createProblem(
        400,
        "operations.invalid_kind",
        "Invalid operation kind",
        "Specify kind as visitor, visitor_checkout, inspection, incident, or incident_status."
      ),
      { status: 400 }
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/operations", startedAt);
  }
}
