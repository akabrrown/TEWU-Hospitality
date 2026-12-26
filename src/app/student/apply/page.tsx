import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { ApplyWizard } from "@/components/student/apply-wizard";

export default async function StudentApplyPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const categories = tewuEngine.getCategoryAvailability();
  const existing = tewuEngine.bookings.some(
    (b) =>
      b.studentId === session.studentId &&
      b.semesterId === tewuEngine.settings.activeSemesterId &&
      ["draft", "submitted", "needs_info", "approved", "confirmed", "active"].includes(b.status)
  );

  return (
    <AppShell role="student" userName={session.name}>
      <ApplyWizard
        categories={categories}
        hasActiveBooking={existing}
        allocationMode={tewuEngine.settings.allocationMode}
      />
    </AppShell>
  );
}
