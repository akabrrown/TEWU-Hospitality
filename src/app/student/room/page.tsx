import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  KeyRound,
  Shield,
  Users,
  Wrench,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { getCategoryBySlug, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { VisitorPassCard } from "@/components/student/visitor-pass-card";
import { formatAccraDate, formatAccraDateTime } from "@/lib/format";

const ROOM_PHOTOS: Record<RoomCategorySlug, string> = {
  "2-in-1-standard":
    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=85",
  "1-in-1-standard":
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85",
  "2-in-1-standard-kitchen":
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=85",
  "1-in-1-standard-kitchen":
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85",
  "2-in-1-big-kitchen":
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85",
};

export default async function StudentRoomPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const allocation = tewuEngine.allocations.find(
    (a) =>
      a.studentId === session.studentId &&
      a.semesterId === tewuEngine.settings.activeSemesterId &&
      ["held", "confirmed", "active"].includes(a.status)
  );
  const room = allocation
    ? tewuEngine.rooms.find((r) => r.id === allocation.roomId)
    : undefined;
  const category = room ? getCategoryBySlug(room.categorySlug) : undefined;
  const inspection = room
    ? tewuEngine.inspections.find((i) => i.roomNumber === room.roomNumber)
    : undefined;

  // Privacy-safe roommate view for 2-in-1 rooms (name, institution, bed only — zero contact/ID/finance PII)
  const otherBeds =
    room && allocation && room.capacity > 1
      ? tewuEngine.beds
          .filter((b) => b.roomId === room.id && b.id !== allocation.bedId)
          .map((bed) => {
            const st = tewuEngine.getBedState(bed.id);
            return {
              id: bed.id,
              bedNumber: bed.bedNumber,
              state: st.state,
              roommate: st.student
                ? {
                    fullName: st.student.fullName,
                    institutionName: st.student.institutionName,
                    level: st.student.level,
                  }
                : null,
            };
          })
      : [];

  return (
    <AppShell role="student" userName={session.name}>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            {tewuEngine.settings.activeSemesterName}
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            My Room &amp; Stay Record
          </h1>
        </div>

        {!allocation || !room || !category ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-8 space-y-4 max-w-xl">
            <BedDouble className="h-8 w-8 text-[#0E4A46]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-bold text-[#0E4A46]">
              No room assigned yet
            </h2>
            <p className="text-sm text-[#4B5955]">
              Submit your semester application to pick an open bed or receive your room assignment.
            </p>
            <Link
              href="/student/apply"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B34E28] px-6 text-sm font-semibold text-white hover:bg-[#963F1E]"
            >
              <span>Book Your Bed</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            {/* Photo Hero */}
            <section className="overflow-hidden rounded-[16px] border border-[#DFD6C5] bg-white grid lg:grid-cols-12">
              <div className="relative lg:col-span-5 min-h-[240px] bg-[#0E4A46]">
                <Image
                  src={ROOM_PHOTOS[room.categorySlug]}
                  alt={category.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-4 text-white">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#EBD2A4]">
                    {room.floor} · {category.name}
                  </p>
                  <p className="font-heading text-2xl font-bold">
                    Room {room.roomNumber} · {allocation.bedNumber}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusChip
                    label={
                      allocation.status === "active"
                        ? "Checked in"
                        : allocation.status === "confirmed"
                          ? "Confirmed · Ready for key handover"
                          : "Held (48h)"
                    }
                    tone={allocation.status === "active" ? "moss" : allocation.status === "confirmed" ? "teal" : "amber"}
                    icon={allocation.status === "active" ? "check" : "bed"}
                  />
                  <span className="text-xs text-[#4B5955] inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatAccraDate(allocation.startsOn)} – {formatAccraDate(allocation.endsOn)}
                  </span>
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#4B5955] mb-2">
                    Included Room Amenities
                  </h2>
                  <ul className="grid grid-cols-2 gap-2 text-sm text-[#1B2321]">
                    {category.amenities.map((a) => (
                      <li key={a} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#2F7D4F] shrink-0" aria-hidden="true" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3 border-t border-[#F2ECE0] pt-4">
                  <Link
                    href="/student/maintenance"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835]"
                  >
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Report Room Fault</span>
                  </Link>
                  <Link
                    href="/house-rules"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#DFD6C5] bg-white px-5 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>House Rules</span>
                  </Link>
                </div>
              </div>
            </section>

            {/* Privacy-Safe Roommate Card (2-in-1 Rooms Only) */}
            {otherBeds.length > 0 && (
              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>Roommate &amp; Shared Bed</span>
                  </h2>
                  <span className="text-[11px] text-[#4B5955]">
                    Contact &amp; financial details kept private
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {otherBeds.map((bed) => (
                    <div
                      key={bed.id}
                      className="rounded-[12px] border border-[#DFD6C5] bg-[#FAF6EF] p-4 flex items-center justify-between gap-3"
                    >
                      {bed.roommate ? (
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0E4A46] text-xs font-bold text-white">
                            {bed.roommate.fullName
                              .split(/\s+/)
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-heading text-sm font-bold text-[#1B2321] truncate">
                              {bed.roommate.fullName}
                            </p>
                            <p className="text-xs text-[#4B5955] truncate">
                              {bed.bedNumber} · {bed.roommate.institutionName} ({bed.roommate.level})
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <p className="font-heading text-sm font-bold text-[#1B2321]">
                            {bed.bedNumber}
                          </p>
                          <p className="text-xs text-[#4B5955]">
                            {bed.state === "free"
                              ? "Currently open — no roommate assigned yet."
                              : "Bed currently unavailable."}
                          </p>
                        </div>
                      )}
                      <StatusChip
                        label={bed.state === "free" ? "Open" : bed.state}
                        tone={bed.state === "occupied" ? "teal" : bed.state === "held" ? "amber" : "moss"}
                        icon="bed"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Check-In & Condition Record */}
            <div className="grid gap-5 md:grid-cols-2">
              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
                <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>Check-In &amp; Key Handover</span>
                </h2>
                {allocation.checkedInAt ? (
                  <div className="space-y-2 text-sm">
                    <p className="text-[#1B2321]">
                      <strong>Checked in:</strong> {formatAccraDateTime(allocation.checkedInAt)}
                    </p>
                    <p className="text-xs text-[#4B5955]">
                      {allocation.checkinNotes ?? "Keys issued and room condition signed off."}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#4B5955]">
                    Bring your official QR receipt and student ID to the Kinshasha Avenue porter desk to collect your room keys.
                  </p>
                )}
              </section>

              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
                <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                  Latest Room Condition Inspection
                </h2>
                {inspection ? (
                  <div className="space-y-1.5 text-sm">
                    <p className="font-heading font-bold text-[#2F7D4F] tabular-nums">
                      Score: {inspection.score} / 100
                    </p>
                    <p className="text-xs text-[#4B5955]">{inspection.notes}</p>
                    <p className="text-[11px] text-[#4B5955]">
                      Recorded {formatAccraDateTime(inspection.inspectedAt)}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#4B5955]">
                    Room condition checklist is logged at check-in and compared at check-out.
                  </p>
                )}
              </section>
            </div>

            {/* Pre-Register Visitor Gate Pass */}
            <VisitorPassCard />
          </>
        )}
      </div>
    </AppShell>
  );
}
