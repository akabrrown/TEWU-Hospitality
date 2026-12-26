import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { PaymentHub } from "@/components/student/payment-hub";

export default async function StudentPayPage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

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
    <AppShell role="student" userName={session.name}>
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
