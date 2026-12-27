import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Lock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { tewuEngine } from "@/lib/domain/engine";
import { dbVerifyReceiptByCode } from "@/lib/db/repository";
import { isLiveMode } from "@/lib/runtime/env";
import { headers } from "next/headers";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { computeReceiptSecurityProof } from "@/lib/receipt-security";
import { generateReceiptQrDataUrl } from "@/lib/qr";
import { EncryptedWatermarkLayer } from "@/components/ui/receipt-watermark";
import { SiteFooter } from "@/components/ui/footer";

export default async function VerifyReceiptPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const host = (await headers()).get("host");
  const live = isLiveMode(host);
  const liveResult = live ? await dbVerifyReceiptByCode(code) : null;
  const result = liveResult ?? (live ? { valid: false as const } : tewuEngine.verifyReceiptByCode(code));

  const proof =
    result.valid && result.receiptNo && result.amountPesewas !== undefined && result.issuedAt
      ? computeReceiptSecurityProof({
          receiptNo: result.receiptNo,
          publicCode: code,
          amountPesewas: result.amountPesewas,
          issuedAt: result.issuedAt,
        })
      : null;

  const qrDataUrl = result.valid ? await generateReceiptQrDataUrl(code) : null;
  const checkedAt = formatAccraDateTime(new Date());

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      {/* Clean Minimal Top Bar */}
      <header className="border-b border-[#DFD6C5] bg-[#FAF6EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[980px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block font-heading text-sm font-bold tracking-[0.14em] uppercase text-[#0E4A46]">
                TEWU Hospitality
              </span>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#4B5955]">
                Receipt Verification
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center px-4 py-10 sm:py-14">
        {result.valid && proof ? (
          <article className="relative overflow-hidden rounded-[18px] border-2 border-[#0E4A46]/20 bg-white shadow-[0_20px_60px_rgba(14,74,70,0.12)]">
            {/* Encrypted Anti-Forgery Watermark Layer */}
            <EncryptedWatermarkLayer
              watermarkText={proof.watermarkToken}
              digestHex={proof.fullHex}
            />

            {/* Top Security Ribbon */}
            <div className="relative z-10 bg-[#0E4A46] px-6 py-5 sm:px-8 text-white flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#C8A252]">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C8A252]/70 bg-[#C8A252]/15 text-[#EBD2A4]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#EBD2A4]">
                    Cryptographically Verified
                  </p>
                  <h1 className="font-heading text-xl font-bold tracking-tight">
                    Authentic Official Receipt
                  </h1>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CD9A8]/40 bg-[#2F7D4F]/30 px-3 py-1 text-xs font-semibold text-[#D6F5E1]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                VALID
              </span>
            </div>

            {/* Certificate Body */}
            <div className="relative z-10 p-6 sm:p-8 space-y-6">
              {/* Highlighted Approved Amount + QR */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 rounded-[14px] border border-[#DFD6C5] bg-[#FAF6EF]/90 p-5">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4B5955]">
                    Approved Payment Amount
                  </p>
                  <p className="font-heading text-3xl sm:text-4xl font-bold text-[#0E4A46] tabular-nums">
                    {formatGhs(result.amountPesewas!)}
                  </p>
                  <p className="text-xs text-[#4B5955]">
                    Tewu Hospitality · Kinshasha Avenue, Accra
                  </p>
                </div>

                {qrDataUrl && (
                  <div className="shrink-0 self-start sm:self-center rounded-[10px] border border-[#DFD6C5] bg-white p-2 shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`QR verification code for ${result.receiptNo}`}
                      width={92}
                      height={92}
                      className="block"
                    />
                  </div>
                )}
              </div>

              {/* Verified Ledger Fields (Privacy-Preserving: Zero Student PII) */}
              <dl className="divide-y divide-[#F2ECE0] border-y border-[#F2ECE0] text-sm">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#4B5955]">Official Receipt No.</dt>
                  <dd className="font-heading font-bold text-[#1B2321] tabular-nums">
                    {result.receiptNo}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#4B5955]">Public Verification Code</dt>
                  <dd className="font-mono text-xs font-bold text-[#0E4A46] bg-[#E4F0EF] px-2.5 py-1 rounded-[6px]">
                    {code.toUpperCase()}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#4B5955]">Issued Date (Accra GMT)</dt>
                  <dd className="font-medium text-[#1B2321] tabular-nums">
                    {formatAccraDateTime(result.issuedAt!)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-[#4B5955]">Ledger Status</dt>
                  <dd className="font-semibold text-[#1E5936]">
                    Management Approved · Immutable
                  </dd>
                </div>
              </dl>

              {/* Digital Security Seal Strip */}
              <div className="rounded-[10px] border border-[#DFD6C5] bg-[#F2ECE0]/70 p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#0E4A46]">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-[0.12em]">
                    <Lock className="h-3.5 w-3.5 text-[#B34E28]" aria-hidden="true" />
                    Digital Security Seal
                  </span>
                  <span className="font-mono text-[#1B2321]">{proof.shortDigest}</span>
                </div>
                <p className="text-[11px] text-[#4B5955] pt-0.5">
                  Verified live on {checkedAt} GMT. Personal resident details are omitted for privacy.
                </p>
              </div>
            </div>
          </article>
        ) : (
          <article className="rounded-[18px] border-2 border-[#E8BDBD] bg-white p-8 shadow-[0_16px_40px_rgba(163,45,45,0.08)] space-y-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FBEAEA] text-[#A32D2D]">
                <XCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A32D2D]">
                  Verification Failed
                </p>
                <h1 className="font-heading text-2xl font-bold text-[#8B2323]">
                  Receipt Not Found
                </h1>
              </div>
            </div>

            <p className="text-sm text-[#4B5955] leading-relaxed">
              Verification code{" "}
              <code className="rounded bg-[#FBEAEA] px-2 py-0.5 font-mono font-bold text-[#8B2323]">
                {code.toUpperCase()}
              </code>{" "}
              does not match any management-approved receipt in Tewu Hospitality&apos;s ledger.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/"
                className="inline-flex min-h-[42px] items-center rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white"
              >
                Back to Home
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[42px] items-center rounded-full border border-[#DFD6C5] px-5 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
              >
                Contact Accounts Desk
              </Link>
            </div>
          </article>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
