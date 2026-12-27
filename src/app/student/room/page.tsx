import Link from "next/link";
import { headers } from "next/headers";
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
import { areWipStudentModulesEnabled, isLiveMode } from "@/lib/runtime/env";
import { svcGetSettings, svcGetStudentStay } from "@/lib/data/service";
import { tewuEngine } from "@/lib/domain/engine";
import { getCategoryBySlug, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { VisitorPassCard } from "@/components/student/visitor-pass-card";
import { RoomPhotoViewer } from "@/components/student/room-photo-viewer";
import { formatAccraDate, formatAccraDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const ROOM_PHOTOS: Record<RoomCategorySlug, string> = {
  "2-in-1-standard": "/images/rooms/room-2in1-standard.jpg",
  "1-in-1-standard": "/images/rooms/room-1in1.jpg",
  "2-in-1-standard-kitchen": "/images/rooms/room-2in1-standard.jpg",
  "1-in-1-standard-kitchen": "/images/rooms/room-1in1.jpg",
  "2-in-1-big-kitchen": "/images/rooms/room-2in1-big.jpg",
};

export default async function StudentRoomPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const hdrs = await headers();
  const host = hdrs.get("host");
  const showWip = areWipStudentModulesEnabled(host);
  const live = isLiveMode(host);

  const [settings, stay] = await Promise.all([
    svcGetSettings(host),
    svcGetStudentStay(session.studentId, host),
  ]);

  const allocation = stay?.allocation ?? null;
  const roommates = stay?.roommates ?? [];
  const category = allocation ? getCategoryBySlug(allocation.categorySlug) : undefined;
  const inspection =
    !live && allocation
      ? tewuEngine.inspections.find((i) => i.roomNumber === allocation.roomNumber)
      : undefined;

  return (
    <AppShell role="student" userName={session.name} showWipModules={showWip}>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            {settings.activeSemesterName}
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            My Room &amp; Stay Record
          </h1>
        </div>

        {!allocation || !category ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-8 space-y-4 max-w-xl">
            <BedDouble className="h-8 w-8 text-[#0E4A46]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-bold text-[#0E4A46]">
              No room assigned yet
            </h2>
            <p className="text-sm text-[#4B5955]">
              Submit a room quote request. Once your bank payment is confirmed, management will allocate your room and bed and it will appear right here.
            </p>
            <Link
              href="/student/apply"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B34E28] px-6 text-sm font-semibold text-white hover:bg-[#963F1E]"
            >
              <span>Request a Quote</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <section className="overflow-hidden rounded-[16px] border border-[#DFD6C5] bg-white grid lg:grid-cols-12">
              <RoomPhotoViewer
                kicker={`${allocation.floor} · ${category.name}`}
                title={`Room ${allocation.roomNumber} · ${allocation.bedNumber}`}
                slides={[
                  {
                    url: ROOM_PHOTOS[allocation.categorySlug],
                    alt: `${category.name} bedroom`,
                    label: "Bedroom",
                  },
                  ...(category.hasKitchen
                    ? [
                        {
                          url: "/images/rooms/room-kitchenette.jpg",
                          alt: "Private in-room kitchenette",
                          label: "Kitchenette",
                        },
                      ]
                    : []),
                  {
                    url:
                      allocation.categorySlug === "1-in-1-standard"
                        ? "/images/rooms/bath-jacuzzi-slate.jpg"
                        : "/images/rooms/room-ensuite.jpg",
                    alt:
                      allocation.categorySlug === "1-in-1-standard"
                        ? "Ensuite bathroom with jacuzzi bathtub"
                        : "Private ensuite bathroom with walk-in glass shower",
                    label: allocation.categorySlug === "1-in-1-standard" ? "Jacuzzi" : "Ensuite",
                  },
                ]}
              />

              <div className="lg:col-span-7 p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusChip
                    label={
                      allocation.status === "active"
                        ? "Checked in"
                        : allocation.status === "confirmed"
                          ? "Confirmed · Ready for key handover"
                          : "Held"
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

            {roommates.length > 0 && (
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
                  {roommates.map((bed) => (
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
                              {bed.bedNumber} · {bed.roommate.institutionName}
                              {bed.roommate.level ? ` (${bed.roommate.level})` : ""}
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
                              ? "Open bed. No roommate assigned yet."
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

            <div className="grid gap-5 md:grid-cols-2">
              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
                <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>Check-In &amp; Key Handover</span>
                </h2>
                {allocation.checkedInAt ? (
                  <p className="text-sm text-[#1B2321]">
                    <strong>Checked in:</strong> {formatAccraDateTime(allocation.checkedInAt)}
                  </p>
                ) : (
                  <p className="text-xs text-[#4B5955]">
                    Bring your student ID and payment confirmation to the Kinshasha Avenue porter desk to collect your room keys.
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

            {!live && <VisitorPassCard />}
          </>
        )}
      </div>
    </AppShell>
  );
}
