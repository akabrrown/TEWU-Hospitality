import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BedDouble, Building2, Check, MapPin, QrCode, ShieldCheck, Smartphone, Utensils } from "lucide-react";
import { tewuEngine } from "@/lib/domain/engine";
import { formatGhs } from "@/lib/format";
import { SiteFooter } from "@/components/ui/footer";
import { StatusChip } from "@/components/ui/status-chip";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

export const revalidate = 60;

const CATEGORY_PHOTOS: Record<RoomCategorySlug, { url: string; alt: string }> = {
  "2-in-1-standard": {
    url: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80",
    alt: "Bright two-bed student residence room with study desks",
  },
  "1-in-1-standard": {
    url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
    alt: "Private single student bedroom with warm lighting and desk",
  },
  "2-in-1-standard-kitchen": {
    url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
    alt: "Modern shared student suite with private kitchenette",
  },
  "1-in-1-standard-kitchen": {
    url: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
    alt: "Self-contained private studio room with kitchen and bath",
  },
  "2-in-1-big-kitchen": {
    url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    alt: "Spacious upper-floor two-bed suite with kitchen",
  },
};

export default function LandingPage() {
  const categories = tewuEngine.getCategoryAvailability();
  const totalFree = categories.reduce((sum, c) => sum + c.freeBeds, 0);

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DFD6C5] bg-[#FAF6EF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold text-[#0E4A46]">
              Tewu Hospitality
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/receipts/verify/TEWU-VRF-8841A"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-xs font-medium text-[#4B5955] hover:text-[#0E4A46]"
            >
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verify Receipt</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center rounded-[8px] border border-[#DFD6C5] bg-white px-4 py-2 text-sm font-medium text-[#1B2321] hover:border-[#0E4A46]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[40px] items-center rounded-[8px] bg-[#B34E28] px-4 py-2 text-sm font-semibold text-white hover:bg-[#963F1E]"
            >
              Book a bed
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Visual-First Full-Bleed Residence Hero */}
        <section className="mx-auto max-w-[1200px] px-4 pt-6 pb-10 sm:px-6 lg:px-8">
          <div className="relative h-[420px] sm:h-[480px] overflow-hidden rounded-[14px] border border-[#DFD6C5] bg-[#0E4A46]">
            <Image
              src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1600&q=85"
              alt="Tewu Hospitality student residence exterior in Accra"
              fill
              priority
              sizes="(max-width: 1200px) 100vw, 1200px"
              className="object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E4A46]/95 via-[#0E4A46]/45 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-xl space-y-3 text-white">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Accra · {tewuEngine.settings.activeSemesterName}</span>
                </div>
                <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl leading-[1.1]">
                  Your own bed in Accra, reserved in minutes.
                </h1>
                <p className="text-sm sm:text-base text-white/90">
                  79 modern rooms across 6 floors. Live bed availability and Mobile Money billing.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] bg-[#B34E28] px-6 py-3 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                >
                  <span>Apply ({totalFree} beds open)</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#rooms"
                  className="inline-flex min-h-[48px] items-center rounded-[8px] bg-white px-5 py-3 text-sm font-semibold text-[#0E4A46] hover:bg-[#FAF6EF] transition-colors"
                >
                  Explore rooms
                </Link>
              </div>
            </div>
          </div>

          {/* Compact Human Trust Strip */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: BedDouble, label: "150 numbered beds", sub: "Zero double-booking" },
              { icon: Smartphone, label: "MTN MoMo & Card", sub: "Plus bank transfer proof" },
              { icon: ShieldCheck, label: "48-hour bed hold", sub: "Locked on approval" },
              { icon: QrCode, label: "QR receipts", sub: "Instant verification" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-[10px] border border-[#DFD6C5] bg-white px-4 py-3"
              >
                <item.icon className="h-5 w-5 shrink-0 text-[#0E4A46]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1B2321] truncate">{item.label}</p>
                  <p className="text-[11px] text-[#4B5955] truncate">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Photo-Led Room Categories (Airbnb / Hostelworld Benchmark) */}
        <section id="rooms" className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-heading text-2xl font-bold text-[#0E4A46]">
              Choose your room
            </h2>
            <span className="text-xs font-medium text-[#4B5955] tabular-nums">
              Ground – 5th Floor · 5 room types
            </span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const photo = CATEGORY_PHOTOS[cat.slug];
              return (
                <article
                  key={cat.id}
                  className="group overflow-hidden rounded-[12px] border border-[#DFD6C5] bg-white flex flex-col"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#F2ECE0]">
                    <Image
                      src={photo.url}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute top-3 left-3">
                      <StatusChip
                        label={cat.freeBeds > 0 ? `${cat.freeBeds} beds free` : "Waitlist"}
                        tone={cat.freeBeds > 5 ? "moss" : cat.freeBeds > 0 ? "amber" : "brick"}
                        icon="bed"
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-heading text-base font-bold text-[#1B2321]">
                          {cat.name}
                        </h3>
                        <span className="font-heading text-lg font-bold text-[#0E4A46] tabular-nums shrink-0">
                          {formatGhs(cat.pricePesewas)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#4B5955]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EF] px-2.5 py-0.5 border border-[#DFD6C5]">
                          <BedDouble className="h-3 w-3 text-[#0E4A46]" aria-hidden="true" />
                          {cat.bedsPerRoom} {cat.bedsPerRoom === 1 ? "bed" : "beds"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EF] px-2.5 py-0.5 border border-[#DFD6C5]">
                          <Check className="h-3 w-3 text-[#2F7D4F]" aria-hidden="true" />
                          Ensuite
                        </span>
                        {cat.hasKitchen && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EF] px-2.5 py-0.5 border border-[#DFD6C5]">
                            <Utensils className="h-3 w-3 text-[#B34E28]" aria-hidden="true" />
                            Kitchen
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#F2ECE0] pt-3">
                      <span className="text-xs text-[#4B5955] tabular-nums">
                        {cat.totalRooms} rooms
                      </span>
                      <Link
                        href={`/register?category=${cat.slug}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#0E4A46] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0A3835] transition-colors"
                      >
                        <span>Reserve</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Visual Residence Spaces Gallery */}
        <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl font-bold text-[#0E4A46] mb-5">
            Life at Tewu Hospitality
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                img: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
                caption: "Quiet study spaces & fiber Wi-Fi",
              },
              {
                img: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80",
                caption: "In-room kitchenettes on upper floors",
              },
              {
                img: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=800&q=80",
                caption: "On-site laundry & 24/7 porter desk",
              },
            ].map((item) => (
              <figure
                key={item.caption}
                className="relative overflow-hidden rounded-[12px] border border-[#DFD6C5] aspect-[4/3] bg-[#F2ECE0]"
              >
                <Image
                  src={item.img}
                  alt={item.caption}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 py-3 text-xs font-semibold text-white">
                  {item.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
