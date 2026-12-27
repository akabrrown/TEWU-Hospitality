import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpDown,
  Car,
  Presentation,
  Shield,
  Shirt,
  UtensilsCrossed,
  Wifi,
  Zap,
} from "lucide-react";
import { EditorialHeader } from "@/components/home/editorial-header";
import { SiteFooter } from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover Tewu Hospitality on Kinshasha Avenue, Accra — 79 ensuite student rooms run with hotel-grade order and security.",
};

export default function AboutPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <EditorialHeader />

      <main className="flex-1 pt-24 sm:pt-32">
        <section className="mx-auto max-w-[1240px] px-4 pb-12 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              About Tewu Hospitality
            </p>
            <h1 className="font-heading text-[clamp(1.875rem,6.5vw,3rem)] font-extrabold text-[#1B2321] leading-[1.08]">
              Student living built around calm, safety, and reliability.
            </h1>
            <p className="text-[15px] sm:text-base text-[#4B5955] leading-relaxed max-w-2xl">
              On Kinshasha Avenue in Accra, Tewu Hospitality provides 79 well-maintained ensuite rooms for 150 students. We run our residence with clear house standards, responsive on-site porters, and transparent digital billing.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-12 h-[240px] sm:h-[380px] lg:h-[420px]">
            <div className="md:col-span-8 relative overflow-hidden rounded-[16px] bg-[#F2ECE0]">
              <Image
                src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=85"
                alt="Tewu Hospitality residence building"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="object-cover"
              />
            </div>
            <div className="hidden md:block md:col-span-4 relative overflow-hidden rounded-[16px] bg-[#F2ECE0]">
              <Image
                src="/images/rooms/room-1in1.jpg"
                alt="Private single student bedroom at Tewu Hospitality"
                fill
                sizes="33vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2">
            {[
              { icon: Shield, title: "24/7 Porter Desk", desc: "Staffed floors, logged visitors, and rapid issue response." },
              { icon: Zap, title: "Standby Power", desc: "Uninterrupted study nights backed by automatic generator." },
              { icon: Wifi, title: "Fiber Wi-Fi", desc: "Reliable campus-grade connectivity across all 6 floors." },
              { icon: Shirt, title: "On-Site Laundry", desc: "Drop off downstairs and track wash status online." },
              { icon: Car, title: "Underground Car Park", desc: "Secure covered basement parking for residents and visitors." },
              { icon: ArrowUpDown, title: "Passenger Elevator", desc: "Smooth lift access across all six floors and basement parking." },
              { icon: Presentation, title: "Conference Room", desc: "Dedicated quiet room for group study, presentations, and meetings." },
              { icon: UtensilsCrossed, title: "Big Stand-Alone Kitchen", desc: "Spacious shared residence kitchen equipped for full meal prep." },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[12px] border border-[#DFD6C5] bg-white p-5 space-y-2"
              >
                <item.icon className="h-5 w-5 text-[#0E4A46]" aria-hidden="true" />
                <h2 className="font-heading text-base font-bold text-[#1B2321]">{item.title}</h2>
                <p className="text-xs text-[#4B5955] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="rounded-[18px] bg-[#0E4A46] p-6 sm:p-10 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-1">
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold">Ready to see the rooms?</h2>
              <p className="text-sm text-white/85">
                Compare our 5 room types or schedule a visit on Kinshasha Avenue.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3">
              <Link
                href="/rooms"
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#B34E28] px-6 text-sm font-semibold text-white hover:bg-[#963F1E]"
              >
                <span>Explore rooms</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center rounded-full bg-white/15 px-5 text-sm font-semibold text-white hover:bg-white/25"
              >
                Book a tour
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
