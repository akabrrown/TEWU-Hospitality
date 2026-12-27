import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BedDouble, Building2, CheckCircle2, CreditCard, FileText, UserPlus } from "lucide-react";
import { EditorialHeader } from "@/components/home/editorial-header";
import { SiteFooter } from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "How to Apply for a Room",
  description:
    "Apply for a room at Tewu Hospitality in 4 steps: create an account, request a quote, pay by bank transfer, and get your room allocation.",
  alternates: {
    canonical: "/how-to-apply",
  },
  openGraph: {
    title: "How to Apply for a Room | Tewu Hospitality",
    description:
      "Apply for a room at Tewu Hospitality in 4 steps: create an account, request a quote, pay by bank transfer, and get your room allocation.",
    url: "/how-to-apply",
    images: [
      {
        url: "/front-night-view.jpg",
        width: 1200,
        height: 630,
        alt: "Front night view of Tewu Hospitality student residence in Accra",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to Apply for a Room | Tewu Hospitality",
    description:
      "Apply for a room at Tewu Hospitality in 4 steps: create an account, request a quote, pay by bank transfer, and get your room allocation.",
    images: ["/front-night-view.jpg"],
  },
};

const STEPS = [
  {
    number: "01",
    title: "Create your student account",
    description:
      "Sign up with your full name, Ghana phone number, email, school details, and emergency contact. This creates your secure student profile.",
    href: "/register",
    cta: "Create account",
    icon: UserPlus,
  },
  {
    number: "02",
    title: "Request a room quote",
    description:
      "Choose your preferred room type and floor, then submit a quote request. You'll see your request status in your student dashboard.",
    href: "/rooms",
    cta: "View rooms",
    icon: FileText,
  },
  {
    number: "03",
    title: "Receive your quote and pay",
    description:
      "Management sends the official amount and payment instructions. Pay by bank transfer or branch deposit using your Quote # as reference, then contact management with your payment reference so it can be confirmed.",
    href: "/contact",
    cta: "Contact management",
    icon: CreditCard,
  },
  {
    number: "04",
    title: "Get your room & bed allocation",
    description:
      "After payment is confirmed, management allocates your room and bed (same-gender room policy applies). You'll see your assigned room in your dashboard and can check in at the porter desk.",
    href: "/login",
    cta: "Sign in to dashboard",
    icon: BedDouble,
  },
] as const;

export default function HowToApplyPage() {
  return (
    <main id="main-content" className="min-h-screen bg-[#FAF6EF] text-[#1B2321]">
      <EditorialHeader />
      <section className="border-b border-[#DFD6C5] bg-[#0E4A46] text-white">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-28 sm:px-6 sm:pb-18 sm:pt-32">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D7EAE7]">How to apply</p>
          <h1 className="mt-3 max-w-3xl font-heading text-3xl font-bold tracking-tight sm:text-5xl">
            Apply for a room in 4 clear steps
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#E6F2F0] sm:text-base">
            From account creation to room allocation. Follow the steps below - your dashboard will show your progress after you sign in.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/register" className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#F4E7D3] px-6 text-sm font-semibold text-[#0E4A46] hover:bg-white">
              Start application
            </Link>
            <Link href="/rooms" className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/30 px-6 text-sm font-semibold text-white hover:bg-white/10">
              See room types
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-4 md:grid-cols-2">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article key={step.number} className="rounded-[18px] border border-[#DFD6C5] bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4F2] text-[#0E4A46]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <span className="font-heading text-2xl font-bold text-[#C9D8D5]">{step.number}</span>
                </div>
                <h2 className="mt-5 font-heading text-xl font-bold text-[#0E4A46]">{step.title}</h2>
                <p className="mt-3 text-sm leading-7 text-[#4B5955]">{step.description}</p>
                <Link href={step.href} className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#0E4A46] underline underline-offset-4">
                  {step.cta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>

        <div className="mt-8 rounded-[18px] border border-[#D8E7E3] bg-[#F3F8F7] p-6">
          <h2 className="font-heading text-lg font-bold text-[#0E4A46]">What you’ll need</h2>
          <ul className="mt-4 grid gap-3 text-sm text-[#35504D] sm:grid-cols-2">
            {[
              "Full legal name, gender, and date of birth",
              "Active Ghana phone number and email address",
              "School / programme / student number",
              "Emergency contact (and guardian details if under 18)",
              "Your Quote # when making bank transfer/deposit",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7D4F]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-center gap-2 text-xs text-[#4B5955]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Need help? Contact TEWU Hospitality on the Contact page or visit the Kinshasha Avenue desk.</span>
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
