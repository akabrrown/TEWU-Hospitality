import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { areWipStudentModulesEnabled } from "@/lib/runtime/env";
import { svcGetCategoryAvailability, svcGetSettings, svcGetStudentProfile, svcListQuotes } from "@/lib/data/service";
import { AppShell } from "@/components/shell/app-shell";
import { RequestQuoteForm } from "@/components/student/request-quote-form";

export const dynamic = "force-dynamic";

export default async function StudentApplyPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const hdrs = await headers();
  const host = hdrs.get("host");
  const showWip = areWipStudentModulesEnabled(host);

  const [categories, settings, quotes, profile] = await Promise.all([
    svcGetCategoryAvailability(host),
    svcGetSettings(host),
    svcListQuotes(session.studentId, host),
    svcGetStudentProfile(session.userId, session.studentId, host),
  ]);

  const terminalStatuses = new Set(["rejected", "cancelled", "lapsed", "completed"]);
  const latestQuote =
    quotes.find((q) => !terminalStatuses.has(q.status)) ?? quotes[0] ?? null;

  return (
    <AppShell role="student" userName={session.name} showWipModules={showWip}>
      <RequestQuoteForm
        categories={categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          bedsPerRoom: c.bedsPerRoom,
          hasKitchen: c.hasKitchen,
          pricePesewas: c.pricePesewas,
          freeBeds: c.freeBeds,
        }))}
        semesterName={settings.activeSemesterName}
        studentInfo={{
          fullName: profile?.student?.fullName ?? session.name,
          studentNumber: profile?.student?.studentNumber ?? "",
          institutionName: profile?.student?.institutionName ?? "UPSA, Accra",
          programme: profile?.student?.programme ?? "",
          level: profile?.student?.level ?? "",
          gender: profile?.student?.gender ?? "",
          email: profile?.email ?? session.email,
          phone: profile?.phone ?? latestQuote?.studentPhone ?? "",
        }}
        existingQuote={
          latestQuote
            ? {
                id: latestQuote.id,
                quoteNo: latestQuote.quoteNo,
                categoryName: latestQuote.categoryName,
                status: latestQuote.status,
                floorPreference: latestQuote.floorPreference,
                notes: latestQuote.notes,
                priceSnapshotPesewas: latestQuote.priceSnapshotPesewas,
                quotedAmountPesewas: latestQuote.quotedAmountPesewas,
                quoteNote: latestQuote.quoteNote,
                paymentReference: latestQuote.paymentReference,
                paymentProofUrl: latestQuote.paymentProofUrl,
                paymentVerifiedAt: latestQuote.paymentVerifiedAt,
                decisionReason: latestQuote.decisionReason,
                submittedAt: latestQuote.submittedAt,
                allocation: latestQuote.allocation
                  ? {
                      roomNumber: latestQuote.allocation.roomNumber,
                      bedNumber: latestQuote.allocation.bedNumber,
                      floor: latestQuote.allocation.floor,
                      status: latestQuote.allocation.status,
                    }
                  : null,
              }
            : null
        }
      />
    </AppShell>
  );
}
