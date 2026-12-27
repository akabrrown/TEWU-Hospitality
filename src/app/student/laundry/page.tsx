import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { areWipStudentModulesEnabled } from "@/lib/runtime/env";
import { AppShell } from "@/components/shell/app-shell";
import { StudentLaundryClient } from "@/components/student/laundry-client";
import { WipComingSoon } from "@/components/student/wip-coming-soon";

export const dynamic = "force-dynamic";

export default async function StudentLaundryPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student") redirect("/login");

  const hdrs = await headers();
  const showWip = areWipStudentModulesEnabled(hdrs.get("host"));

  return (
    <AppShell role="student" userName={session.name} showWipModules={showWip}>
      {showWip ? (
        <StudentLaundryClient />
      ) : (
        <WipComingSoon
          title="On-site laundry is coming soon"
          description="Our laundry service is being prepared before opening to residents. You can still view your room, request a quote, and report maintenance from your dashboard."
        />
      )}
    </AppShell>
  );
}
