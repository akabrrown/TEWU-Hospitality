import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  Clock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { tewuEngine } from "@/lib/domain/engine";
import { formatGhs } from "@/lib/format";
import { SiteFooter } from "@/components/ui/footer";
import { StatusChip } from "@/components/ui/status-chip";

export const revalidate = 60;

export default function LandingPage() {
  const categories = tewuEngine.getCategoryAvailability();
  const totalFree = categories.reduce((sum, c) => sum + c.freeBeds, 0);
  const totalBeds = categories.reduce((sum, c) => sum + c.totalBeds, 0);

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DFD6C5] bg-[#FAF6EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block font-heading text-base font-bold text-[#0E4A46]">
                Tewu Hospitality
              </span>
              <span className="block text-[11px] text-[#4B5955]">
                Accra · Student Residence
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/receipts/verify/TEWU-VRF-8841A"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-[8px] border border-[#DFD6C5] bg-white px-3 py-2 text-xs font-medium text-[#1B2321] hover:border-[#0E4A46] transition-colors"
            >
              <QrCode className="h-3.5 w-3.5 text-[#0E4A46]" aria-hidden="true" />
              <span>Verify Receipt</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center rounded-[8px] border border-[#0E4A46] px-4 py-2 text-sm font-medium text-[#0E4A46] hover:bg-[#0E4A46] hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[40px] items-center rounded-[8px] bg-[#B34E28] px-4 py-2 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
            >
              Apply now
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero — Status-First Editorial Split */}
        <section className="border-b border-[#DFD6C5] bg-[#F2ECE0]/50">
          <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16 lg:px-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip
                  label={`${tewuEngine.settings.activeSemesterName} · Open`}
                  tone="moss"
                  icon="check"
                />
                <StatusChip
                  label={`${totalFree} of ${totalBeds} beds available`}
                  tone="teal"
                  icon="bed"
                />
              </div>

              <h1 className="font-heading text-3xl font-bold tracking-tight text-[#0E4A46] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Orderly student housing with live bed availability and transparent Mobile Money billing.
              </h1>

              <p className="max-w-2xl text-base text-[#4B5955] leading-relaxed">
                Serving students across UG Legon, UPSA, GIMPA, GCTU, and partner institutions.
                Apply online in minutes, see your exact bed allocation, track management payment approval step by step, and download QR-verifiable receipts.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-[8px] bg-[#0E4A46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                >
                  <span>Start Student Application</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-[8px] border border-[#DFD6C5] bg-white px-5 py-2.5 text-sm font-medium text-[#1B2321] hover:border-[#0E4A46] transition-colors"
                >
                  <span>Portal Sign In (Student &amp; Staff)</span>
                </Link>
              </div>
            </div>

            {/* Trust & Operational Guarantees Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 space-y-4">
                <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
                  How Tewu Hospitality protects your stay
                </h2>
                <ul className="space-y-3.5 text-sm text-[#1B2321]">
                  <li className="flex items-start gap-3">
                    <BedDouble className="mt-0.5 h-5 w-5 shrink-0 text-[#0E4A46]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Individual bed guarantee</p>
                      <p className="text-xs text-[#4B5955]">
                        Every allocation is locked to a specific numbered bed across 79 rooms (Ground–5th Floor). Double-booking is impossible.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#8F5B0C]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">48-hour bed hold after approval</p>
                      <p className="text-xs text-[#4B5955]">
                        Once approved, your assigned bed is held for 48 hours while you complete your initial deposit.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#2F7D4F]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Mobile Money, Card &amp; Bank Proof</p>
                      <p className="text-xs text-[#4B5955]">
                        Pay with MTN MoMo, Telecel Cash, card, or upload bank transfer proof. Track all 4 approval stages live.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0E4A46]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">QR-verifiable official receipts</p>
                      <p className="text-xs text-[#4B5955]">
                        Every management-approved payment generates a numbered receipt verifiable instantly by public QR code.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Live Room Categories (Verified 79 Rooms / 150 Beds) */}
        <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#0E4A46]">
                Room Categories &amp; Live Bed Availability
              </h2>
              <p className="mt-1 text-sm text-[#4B5955]">
                Fixed category rates frozen onto your invoice upon approval. No hidden fees.
              </p>
            </div>
            <p className="text-xs text-[#4B5955] tabular-nums">
              79 rooms · 150 beds · Ground to 5th Floor
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <article
                key={cat.id}
                className="flex flex-col justify-between rounded-[10px] border border-[#DFD6C5] bg-white p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-heading text-lg font-bold text-[#1B2321]">
                      {cat.name}
                    </h3>
                    <StatusChip
                      label={cat.freeBeds > 0 ? `${cat.freeBeds} beds free` : "Waitlist"}
                      tone={cat.freeBeds > 5 ? "moss" : cat.freeBeds > 0 ? "amber" : "brick"}
                      icon="bed"
                    />
                  </div>

                  <div className="flex items-baseline gap-2 border-y border-[#F2ECE0] py-3">
                    <span className="font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">
                      {formatGhs(cat.pricePesewas)}
                    </span>
                    <span className="text-xs text-[#4B5955]">per period</span>
                  </div>

                  <p className="text-sm text-[#4B5955] leading-relaxed">
                    {cat.description}
                  </p>

                  <ul className="space-y-1.5 pt-1 text-xs text-[#1B2321]">
                    {cat.amenities.map((a) => (
                      <li key={a} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#2F7D4F] shrink-0" aria-hidden="true" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F2ECE0] pt-4">
                  <span className="text-xs text-[#4B5955] tabular-nums">
                    {cat.totalRooms} rooms · {cat.bedsPerRoom} {cat.bedsPerRoom === 1 ? "bed" : "beds"}/room
                  </span>
                  <Link
                    href={`/register?category=${cat.slug}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#0E4A46] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0A3835] transition-colors"
                  >
                    <span>Apply</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4-Step Journey */}
        <section className="border-t border-[#DFD6C5] bg-[#F2ECE0]/40">
          <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
            <h2 className="font-heading text-2xl font-bold text-[#0E4A46] mb-6">
              From application to key handover
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Register & Apply",
                  desc: "Create your student profile, select your institution and preferred room category. Drafts autosave.",
                },
                {
                  step: "02",
                  title: "Review & Bed Hold",
                  desc: "Management verifies documents, freezes your invoice price, and assigns a specific bed on a 48h hold.",
                },
                {
                  step: "03",
                  title: "Pay & Track Approval",
                  desc: "Pay via Mobile Money, card, or bank transfer. Follow the 4-step approval timeline to official QR receipt.",
                },
                {
                  step: "04",
                  title: "Check In & Stay",
                  desc: "Collect your keys at the desk, confirm room condition, and access laundry and maintenance from your phone.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-2"
                >
                  <span className="font-heading text-xs font-bold tracking-wider text-[#B34E28] tabular-nums">
                    STEP {item.step}
                  </span>
                  <h3 className="font-heading text-base font-bold text-[#1B2321]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#4B5955] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
