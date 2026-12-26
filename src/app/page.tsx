import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, MapPin, Navigation, Shield, Wifi, Zap } from "lucide-react";
import { tewuEngine } from "@/lib/domain/engine";
import { SiteFooter } from "@/components/ui/footer";
import { RoomShowcase, type ShowcaseCategory } from "@/components/home/room-showcase";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

export const revalidate = 60;

const CATEGORY_META: Record<
  RoomCategorySlug,
  { url: string; alt: string; floorRange: string }
> = {
  "2-in-1-standard": {
    url: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80",
    alt: "Two-bed shared room with study desks",
    floorRange: "Ground – 5th Floor",
  },
  "1-in-1-standard": {
    url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
    alt: "Private single room with natural light",
    floorRange: "Ground & 1st Floor",
  },
  "2-in-1-standard-kitchen": {
    url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
    alt: "Shared two-bed suite with private kitchen",
    floorRange: "3rd – 5th Floor",
  },
  "1-in-1-standard-kitchen": {
    url: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
    alt: "Private studio room with kitchenette",
    floorRange: "3rd – 5th Floor",
  },
  "2-in-1-big-kitchen": {
    url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    alt: "Spacious upper-floor two-bed suite with kitchen",
    floorRange: "4th & 5th Floor",
  },
};

export default function LandingPage() {
  const rawCategories = tewuEngine.getCategoryAvailability();
  const totalFree = rawCategories.reduce((sum, c) => sum + c.freeBeds, 0);

  const showcaseCategories: ShowcaseCategory[] = rawCategories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    bedsPerRoom: c.bedsPerRoom,
    hasKitchen: c.hasKitchen,
    totalRooms: c.totalRooms,
    freeBeds: c.freeBeds,
    pricePesewas: c.pricePesewas,
    photoUrl: CATEGORY_META[c.slug].url,
    photoAlt: CATEGORY_META[c.slug].alt,
    floorRange: CATEGORY_META[c.slug].floorRange,
  }));

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      {/* Minimal Editorial Header */}
      <header className="sticky top-0 z-20 border-b border-[#DFD6C5]/80 bg-[#FAF6EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold tracking-tight text-[#0E4A46]">
              Tewu Hospitality
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5955]">
            <Link href="#rooms" className="hover:text-[#0E4A46] transition-colors">
              Rooms
            </Link>
            <Link href="#spaces" className="hover:text-[#0E4A46] transition-colors">
              Spaces
            </Link>
            <Link href="#location" className="hover:text-[#0E4A46] transition-colors">
              Location
            </Link>
            <Link href="/house-rules" className="hover:text-[#0E4A46] transition-colors">
              House Rules
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center rounded-[8px] px-3.5 py-2 text-sm font-semibold text-[#1B2321] hover:bg-[#F2ECE0] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[40px] items-center rounded-[8px] bg-[#0E4A46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
            >
              Book a bed
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Editorial Hero + Architectural 3-Photo Bento */}
        <section className="mx-auto max-w-[1240px] px-4 pt-10 pb-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between mb-8">
            <div className="max-w-2xl space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Accra · 2026/2027 Admissions Open</span>
              </p>
              <h1 className="font-heading text-4xl font-bold tracking-tight text-[#1B2321] sm:text-5xl lg:text-[54px] lg:leading-[1.06]">
                A quieter, sharper place to live while you study.
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[10px] bg-[#B34E28] px-6 py-3 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <span>Reserve your bed</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#rooms"
                className="inline-flex min-h-[48px] items-center rounded-[10px] border border-[#DFD6C5] bg-white px-5 py-3 text-sm font-semibold text-[#1B2321] hover:border-[#0E4A46] transition-colors"
              >
                View rooms
              </Link>
            </div>
          </div>

          {/* Unfiltered 3-Photo Architectural Mosaic */}
          <div className="grid gap-3 md:grid-cols-12 h-[380px] sm:h-[460px]">
            <div className="relative md:col-span-8 overflow-hidden rounded-[16px] bg-[#F2ECE0]">
              <Image
                src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1600&q=85"
                alt="Tewu Hospitality student residence building"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="object-cover"
              />
            </div>
            <div className="hidden md:grid md:col-span-4 grid-rows-2 gap-3">
              <div className="relative overflow-hidden rounded-[16px] bg-[#F2ECE0]">
                <Image
                  src="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80"
                  alt="Private student bedroom interior"
                  fill
                  priority
                  sizes="33vw"
                  className="object-cover"
                />
              </div>
              <div className="relative overflow-hidden rounded-[16px] bg-[#F2ECE0]">
                <Image
                  src="https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80"
                  alt="Upper-floor student suite with kitchenette"
                  fill
                  sizes="33vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Clean Typographic Residence Numbers (No Cluttered Boxes) */}
          <div className="mt-8 grid grid-cols-2 gap-6 border-y border-[#DFD6C5] py-6 sm:grid-cols-4">
            <div>
              <p className="font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">79</p>
              <p className="text-xs text-[#4B5955]">Ensuite rooms across 6 floors</p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">
                {totalFree}
              </p>
              <p className="text-xs text-[#4B5955]">Open beds for Semester 1</p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-[#0E4A46]">MoMo &amp; Card</p>
              <p className="text-xs text-[#4B5955]">Pay online or by bank slip</p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-[#0E4A46]">24 / 7</p>
              <p className="text-xs text-[#4B5955]">On-site porters &amp; backup power</p>
            </div>
          </div>
        </section>

        {/* Interactive Room Showcase */}
        <RoomShowcase categories={showcaseCategories} />

        {/* Shared Spaces Photo Strip */}
        <section id="spaces" className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              Everyday Living
            </p>
            <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Built for real semester life.
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                img: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
                title: "Quiet study floors",
                sub: "High-speed fiber Wi-Fi and backup power.",
              },
              {
                img: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80",
                title: "Private kitchenettes",
                sub: "Available on 3rd, 4th, and 5th floor suites.",
              },
              {
                img: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=900&q=80",
                title: "On-site laundry",
                sub: "Drop off and get notified when ready.",
              },
            ].map((item) => (
              <figure key={item.title} className="space-y-3">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[#F2ECE0]">
                  <Image
                    src={item.img}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <figcaption>
                  <p className="font-heading text-base font-bold text-[#1B2321]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#4B5955]">{item.sub}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Campus Proximity & Real Embedded Map */}
        <section id="location" className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-[16px] bg-[#0E4A46] text-white grid lg:grid-cols-12">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#EBD2A4]">
                  Location · Accra
                </p>
                <h2 className="font-heading text-3xl font-bold leading-tight">
                  Minutes from Legon, UPSA, GIMPA &amp; GCTU.
                </h2>
                <div className="flex flex-wrap gap-5 pt-1 text-xs text-white/85">
                  <span className="inline-flex items-center gap-1.5">
                    <Wifi className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                    Fiber Wi-Fi
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                    Standby Generator
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                    24/7 Porter Desk
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-[#B34E28] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                >
                  <span>Apply for 2026/2027</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="https://maps.app.goo.gl/8b1irWJBDijt8i5H6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-white/12 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  <span>Get directions</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[300px] lg:min-h-[360px] bg-[#0A3835]">
              <iframe
                title="Tewu Hospitality location on Google Maps"
                src="https://maps.google.com/maps?q=5.637792,-0.165228&z=16&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full min-h-[300px] lg:min-h-[360px] border-0"
              />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
