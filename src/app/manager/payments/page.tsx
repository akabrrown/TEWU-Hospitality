import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/shell/app-shell";
import { PaymentQueue } from "@/components/manager/payment-queue";

export default async function ManagerPaymentsPage() {
  const session = await getServerSession();
  if (!session || session.role !== "manager") redirect("/login");

  return (
    <AppShell role="manager" userName={session.name}>
      <PaymentQueue currentUserId={session.userId} />
    </AppShell>
  );
}
