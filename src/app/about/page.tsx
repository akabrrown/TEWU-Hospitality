import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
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
    "Tewu Hospitality on Kinshasha Avenue, Accra: 79 ensuite student rooms, 24/7 porters, standby power, and on-site laundry.",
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
              A quiet, well-run place to live while you study.
            </h1>
            <p className="text-[15px] sm:text-base text-[#4B5955] leading-relaxed max-w-2xl">
              Tewu Hospitality has 79 ensuite rooms for 150 students on Kinshasha Avenue, Accra. Porters are at the front desk day and night, rent is billed clearly in cedis, and all stays follow the UPSA academic calendar.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-12 h-[240px] sm:h-[380px] lg:h-[420px]">
            <div className="md:col-span-8 relative overflow-hidden rounded-[16px] bg-[#F2ECE0]">
              <Image
                src="/images/rooms/lobby-reception.jpg"
                alt="24/7 Reception and Porter Desk at Tewu Hospitality"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="object-cover"
              />
            </div>
            <div className="hidden md:block md:col-span-4 relative overflow-hidden rounded-[16px] bg-[#F2ECE0]">
              <Image
                src="/images/rooms/lobby-elevator.jpg"
                alt="Passenger elevator and basement car park lobby at Tewu Hospitality"
                fill
                sizes="33vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <h2 className="font-heading text-lg font-bold text-[#0E4A46]">Available Now</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { icon: Shield, title: "24/7 Porter Desk", desc: "Porters on duty day and night for check-in, visitors, and room help." },
                { icon: Zap, title: "Standby Power", desc: "65 dB standby generator switches on automatically when ECG goes out." },
                { icon: Car, title: "Car Park", desc: "Covered parking for residents and visitors." },
                { icon: ArrowUpDown, title: "Passenger Elevator", desc: "Lift from the car park to all six floors." },
                { icon: Presentation, title: "Conference Room", desc: "Quiet room for group study, project work, and meetings." },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[12px] border border-[#DFD6C5] bg-white p-5 space-y-2"
                >
                  <item.icon className="h-5 w-5 text-[#0E4A46]" aria-hidden="true" />
                  <h3 className="font-heading text-base font-bold text-[#1B2321]">{item.title}</h3>
                  <p className="text-xs text-[#4B5955] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-lg font-bold text-[#1B2321]">Coming Soon</h2>
                <span className="rounded-full border border-[#EBD2A4] bg-[#FBF1DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A4B07]">
                  In Progress
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { icon: Shirt, title: "On-Site Laundry", desc: "Drop-off wash service with online status tracking." },
                  { icon: UtensilsCrossed, title: "Common Kitchen", desc: "Spacious shared kitchen for full cooking." },
                  { icon: BookOpen, title: "Study Room", desc: "Quiet shared study room for reading and exam prep." },
                  { icon: Wifi, title: "Building Wi-Fi", desc: "High-speed internet rollout across all six floors." },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[12px] border border-dashed border-[#DFD6C5] bg-[#FAF6EF] p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <item.icon className="h-5 w-5 text-[#4B5955]" aria-hidden="true" />
                      <span className="rounded-full bg-[#F2ECE0] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4B5955]">
                        Coming Soon
                      </span>
                    </div>
                    <h3 className="font-heading text-base font-bold text-[#1B2321]">{item.title}</h3>
                    <p className="text-xs text-[#4B5955] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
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
