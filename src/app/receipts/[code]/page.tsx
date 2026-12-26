import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Building2, CheckCircle2, Lock } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { generateReceiptQrDataUrl, getReceiptVerifyUrl } from "@/lib/qr";
import { computeReceiptSecurityProof } from "@/lib/receipt-security";
import { EncryptedWatermarkLayer } from "@/components/ui/receipt-watermark";
import { PrintReceiptButton } from "@/components/ui/print-receipt-button";

export default async function OfficialReceiptPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login");

  const { code } = await params;
  const receipt = tewuEngine.receipts.find(
    (r) => r.publicCode.toUpperCase() === code.trim().toUpperCase()
  );

  if (!receipt) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#FAF6EF] p-6">
        <div className="max-w-md rounded-[10px] border border-[#DFD6C5] bg-white p-6 space-y-3 text-center">
          <h1 className="font-heading text-xl font-bold text-[#8B2323]">Receipt Not Found</h1>
          <p className="text-sm text-[#4B5955]">
            No approved receipt matches code <span className="font-mono">{code}</span>.
          </p>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center rounded-[8px] bg-[#0E4A46] px-4 text-xs font-semibold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const payment = tewuEngine.payments.find((p) => p.id === receipt.paymentId);
  // IDOR protection: students can only view their own receipts; porters cannot view receipts
  if (session.role === "porter" || session.role === "laundry_staff") {
    redirect("/login");
  }
  if (session.role === "student" && payment && payment.studentId !== session.studentId) {
    redirect("/student/pay");
  }

  const student = payment
    ? tewuEngine.students.find((s) => s.id === payment.studentId)
    : undefined;
  const invoice = payment
    ? tewuEngine.invoices.find((i) => i.id === payment.invoiceId)
    : undefined;
  const allocation = student
    ? tewuEngine.allocations.find(
        (a) =>
          a.studentId === student.id &&
          ["held", "confirmed", "active"].includes(a.status)
      )
    : undefined;

  const qrDataUrl = await generateReceiptQrDataUrl(receipt.publicCode);
  const verifyUrl = getReceiptVerifyUrl(receipt.publicCode);
  const proof = computeReceiptSecurityProof({
    receiptNo: receipt.receiptNo,
    publicCode: receipt.publicCode,
    amountPesewas: receipt.amountPesewas,
    issuedAt: receipt.issuedAt,
  });

  return (
    <div className="min-h-dvh bg-[#FAF6EF] py-8 px-4 print:bg-white print:p-0">
      <div className="mx-auto max-w-[700px] space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Link
            href={session.role === "student" ? "/student/pay" : "/manager/payments"}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to payments</span>
          </Link>
          <PrintReceiptButton />
        </div>

        <article className="relative overflow-hidden rounded-[16px] border-2 border-[#0E4A46]/25 bg-white shadow-[0_18px_50px_rgba(14,74,70,0.1)] print:border print:shadow-none print:rounded-none">
          <EncryptedWatermarkLayer
            watermarkText={proof.watermarkToken}
            digestHex={proof.fullHex}
          />

          <div className="relative z-10 bg-[#0E4A46] px-6 py-5 sm:px-8 text-white border-b-2 border-[#C8A252] flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#C8A252]/60 bg-white/10 text-[#EBD2A4]">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-heading text-xl font-bold tracking-[0.06em] uppercase">
                  Tewu Hospitality
                </h1>
                <p className="text-xs text-white/80">
                  Official Accommodation Payment Receipt · Kinshasha Avenue, Accra
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#8CD9A8]/40 bg-[#2F7D4F]/30 px-2.5 py-0.5 text-xs font-semibold text-[#D6F5E1]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Management Approved
              </span>
              <p className="mt-1 font-heading text-sm font-bold text-[#EBD2A4] tabular-nums">
                {receipt.receiptNo}
              </p>
            </div>
          </div>

          <div className="relative z-10 p-6 sm:p-8 space-y-6">

          {/* Amount Callout */}
          <div className="rounded-[10px] bg-[#FAF6EF] border border-[#DFD6C5] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#4B5955]">
                Amount Received &amp; Approved
              </p>
              <p className="mt-1 font-heading text-3xl font-bold text-[#0E4A46] tabular-nums">
                {formatGhs(receipt.amountPesewas)}
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-[#4B5955]">
              <p>Issued (Accra)</p>
              <p className="font-semibold text-[#1B2321] tabular-nums">
                {formatAccraDateTime(receipt.issuedAt)}
              </p>
            </div>
          </div>

          {/* Structured Details */}
          <dl className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs text-[#4B5955]">Resident Name</dt>
              <dd className="font-semibold text-[#1B2321]">{receipt.studentName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5955]">Institution &amp; Student ID</dt>
              <dd className="font-medium text-[#1B2321]">
                {student ? `${student.institutionName} (${student.studentNumber})` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5955]">Academic Period &amp; Bed</dt>
              <dd className="font-medium text-[#1B2321]">
                {tewuEngine.settings.activeSemesterName}
                {allocation ? ` · Room ${allocation.roomNumber} (${allocation.bedNumber})` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5955]">Invoice &amp; Payment Reference</dt>
              <dd className="font-mono text-xs font-semibold text-[#1B2321]">
                {invoice?.invoiceNo ?? "—"} ·{" "}
                {payment?.gatewayReference ?? payment?.proofReference ?? payment?.method.toUpperCase()}
              </dd>
            </div>
          </dl>

          {/* Scannable QR Verification Block */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 border-t border-[#DFD6C5] pt-5">
            <div className="space-y-1 text-center sm:text-left">
              <p className="font-heading text-sm font-bold text-[#0E4A46]">
                Scan to Verify Authenticity
              </p>
              <p className="text-xs text-[#4B5955] max-w-sm">
                Scan this QR code with any phone camera to confirm this receipt directly against Tewu Hospitality&apos;s approved ledger.
              </p>
              <p className="text-xs font-mono text-[#1B2321] pt-1">
                Code: <strong>{receipt.publicCode}</strong>
              </p>
              <p className="text-[11px] text-[#4B5955] break-all">{verifyUrl}</p>
            </div>

            <div className="shrink-0 rounded-[10px] border border-[#DFD6C5] bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR code verifying receipt ${receipt.receiptNo}`}
                width={148}
                height={148}
                className="block"
              />
            </div>
          </div>

          <div className="rounded-[10px] border border-[#DFD6C5] bg-[#F2ECE0]/70 p-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0E4A46]">
              <Lock className="h-3.5 w-3.5 text-[#B34E28]" aria-hidden="true" />
              HMAC-SHA256 Watermark Seal
            </span>
            <span className="font-mono font-bold text-[#1B2321]">{proof.shortDigest}</span>
          </div>

          <div className="flex items-center justify-between border-t border-[#F2ECE0] pt-3 text-[11px] text-[#4B5955]">
            <span>Tewu Hospitality · Cryptographically watermarked official receipt</span>
            <span>Powered by Codey Dev</span>
          </div>
          </div>
        </article>
      </div>
    </div>
  );
}
