import { NextRequest } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { tewuEngine } from "@/lib/domain/engine";
import { ROOM_CATEGORIES } from "@/lib/data/tewu-rooms";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "rooms.view_all");
  if ("error" in auth) return auth.error;

  try {
    const isPorter = auth.session.role === "porter";
    const categoryMap = new Map(ROOM_CATEGORIES.map((c) => [c.slug, c]));

    const rooms = tewuEngine.rooms.map((room) => {
      const cat = categoryMap.get(room.categorySlug)!;
      const roomBeds = tewuEngine.beds
        .filter((b) => b.roomId === room.id)
        .map((bed) => {
          const state = tewuEngine.getBedState(bed.id);
          return {
            id: bed.id,
            bedNumber: bed.bedNumber,
            state: state.state,
            holdExpiresAt: state.allocation?.holdExpiresAt,
            allocationId: state.allocation?.id,
            allocationStatus: state.allocation?.status,
            occupant: state.student
              ? {
                  studentId: state.student.id,
                  fullName: state.student.fullName,
                  gender: state.student.gender,
                  institutionName: state.student.institutionName,
                  studentNumber: state.student.studentNumber,
                }
              : null,
          };
        });

      const roomGender = tewuEngine.getRoomGender(room.id);

      return {
        id: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        floorOrder: room.floorOrder,
        categorySlug: room.categorySlug,
        categoryName: cat.name,
        shortLabel: cat.shortLabel,
        capacity: room.capacity,
        roomGender,
        // BR-06: Porters never receive financial/price fields
        ...(isPorter ? {} : { pricePesewas: cat.pricePesewas }),
        condition: room.condition,
        status: room.status,
        beds: roomBeds,
      };
    });

    const approvedBookings = isPorter
      ? []
      : tewuEngine.bookings
          .filter((b) => b.status === "approved")
          .filter(
            (b) =>
              !tewuEngine.allocations.some(
                (a) =>
                  a.bookingId === b.id &&
                  (a.status === "held" || a.status === "confirmed" || a.status === "active")
              )
          )
          .map((b) => {
            const stu = tewuEngine.students.find((s) => s.id === b.studentId);
            return {
              bookingId: b.id,
              bookingNo: b.bookingNo,
              categorySlug: b.categorySlug,
              studentName: stu?.fullName ?? "Student",
              studentGender: stu?.gender ?? "male",
              institutionName: stu?.institutionName ?? "",
            };
          });

    return jsonOk(
      { semester: tewuEngine.settings.activeSemesterName, rooms, approvedBookings },
      "/api/v1/floor-map",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/floor-map", startedAt);
  }
}
