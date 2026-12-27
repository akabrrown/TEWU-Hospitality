import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { areWipStudentModulesEnabled } from "@/lib/runtime/env";
import { svcGetCategoryAvailability, svcGetSettings, svcListQuotes } from "@/lib/data/service";
import { AppShell } from "@/components/shell/app-shell";
import { RequestQuoteForm } from "@/components/student/request-quote-form";

export const dynamic = "force-dynamic";

export default async function StudentApplyPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const hdrs = await headers();
  const host = hdrs.get("host");
  const showWip = areWipStudentModulesEnabled(host);

  const [categories, settings, quotes] = await Promise.all([
    svcGetCategoryAvailability(host),
    svcGetSettings(host),
    svcListQuotes(session.studentId, host),
  ]);

  const latestQuote = quotes[0] ?? null;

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
