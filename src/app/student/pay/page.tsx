import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { areWipStudentModulesEnabled } from "@/lib/runtime/env";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { PaymentHub } from "@/components/student/payment-hub";
import { WipComingSoon } from "@/components/student/wip-coming-soon";

export const dynamic = "force-dynamic";

export default async function StudentPayPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const hdrs = await headers();
  const showWip = areWipStudentModulesEnabled(hdrs.get("host"));

  if (!showWip) {
    return (
      <AppShell role="student" userName={session.name} showWipModules={false}>
        <WipComingSoon
          title="Online payments & receipts are opening soon"
          description="For now, submit a room quote request from your portal. Management will send your official fee and bank transfer details directly, and confirm your room and bed once payment clears."
        />
      </AppShell>
    );
  }

  const invoice = tewuEngine.invoices.find(
    (i) => i.studentId === session.studentId && i.semesterId === tewuEngine.settings.activeSemesterId
  );
  const balance = invoice ? tewuEngine.getInvoiceBalance(invoice.id) : null;
  const payments = tewuEngine.payments
    .filter((p) => p.studentId === session.studentId)
    .map((p) => ({
      ...p,
      receipt: tewuEngine.receipts.find((r) => r.paymentId === p.id) ?? null,
    }));

  return (
    <AppShell role="student" userName={session.name} showWipModules={true}>
      <PaymentHub
        invoiceId={invoice?.id}
        invoiceNo={invoice?.invoiceNo}
        chargedPesewas={balance?.chargedPesewas ?? 0}
        paidPesewas={balance?.paidPesewas ?? 0}
        balancePesewas={balance?.balancePesewas ?? 0}
        initialPayments={payments}
      />
    </AppShell>
  );
}
