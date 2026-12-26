import Link from "next/link";
import { Building2, CheckCircle2, XCircle } from "lucide-react";
import { tewuEngine } from "@/lib/domain/engine";
import { dbVerifyReceiptByCode } from "@/lib/db/repository";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { SiteFooter } from "@/components/ui/footer";

export default async function VerifyReceiptPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const liveResult = await dbVerifyReceiptByCode(code);
  const result = liveResult ?? tewuEngine.verifyReceiptByCode(code);

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <header className="border-b border-[#DFD6C5] bg-[#FAF6EF]">
        <div className="mx-auto flex max-w-[960px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold text-[#0E4A46]">
              Tewu Hospitality · Receipt Verification
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12">
        <div className="w-full rounded-[10px] border border-[#DFD6C5] bg-white p-6 sm:p-8 space-y-5">
          {result.valid ? (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E6F3EB] text-[#2F7D4F]">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-heading text-xl font-bold text-[#1E5936]">
                    Valid Official Receipt
                  </h1>
                  <p className="text-xs text-[#4B5955]">
                    Verified against Tewu Hospitality&apos;s approved payment ledger.
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-[#F2ECE0] border-y border-[#F2ECE0] text-sm">
                <div className="flex justify-between py-3">
                  <dt className="text-[#4B5955]">Verification Code</dt>
                  <dd className="font-mono font-semibold text-[#1B2321]">{code.toUpperCase()}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[#4B5955]">Receipt Number</dt>
                  <dd className="font-semibold text-[#1B2321] tabular-nums">{result.receiptNo}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[#4B5955]">Approved Amount</dt>
                  <dd className="font-heading font-bold text-[#0E4A46] tabular-nums">
                    {formatGhs(result.amountPesewas!)}
                  </dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[#4B5955]">Issued Date (Accra)</dt>
                  <dd className="text-[#1B2321] tabular-nums">
                    {formatAccraDateTime(result.issuedAt!)}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-[#4B5955]">
                For student privacy, personal names and room details are intentionally omitted from public QR verification.
              </p>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FBEAEA] text-[#A32D2D]">
                  <XCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-heading text-xl font-bold text-[#8B2323]">
                    Receipt Not Found
                  </h1>
                  <p className="text-xs text-[#4B5955]">
                    Code <span className="font-mono">{code}</span> does not match any approved receipt.
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#4B5955]">
                Receipts are issued only after management approves a payment. Check the code printed on your PDF receipt or contact the hostel accounts desk.
              </p>
            </div>
          )}

          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center justify-center rounded-[8px] border border-[#DFD6C5] px-4 py-2 text-sm font-medium text-[#0E4A46] hover:bg-[#F2ECE0]"
          >
            Back to Tewu Hospitality
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
