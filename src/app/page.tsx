import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Car,
  MapPin,
  Navigation,
  Phone,
  Presentation,
  Shield,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import { svcGetCategoryAvailability, svcGetSettings } from "@/lib/data/service";
import { SiteFooter } from "@/components/ui/footer";
import { EditorialHeader } from "@/components/home/editorial-header";
import { GallerySlideshow } from "@/components/home/gallery-slideshow";
import { RoomShowcase, type RoomPhotoSlide, type ShowcaseCategory } from "@/components/home/room-showcase";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

export const revalidate = 60;

const ENSUITE_SLIDE: RoomPhotoSlide = {
  url: "/images/rooms/room-ensuite.jpg",
  alt: "Private ensuite bathroom with frameless glass walk-in shower and water heater",
  label: "Walk-In Shower",
};

const JACUZZI_SLIDE: RoomPhotoSlide = {
  url: "/images/rooms/bath-jacuzzi-slate.jpg",
  alt: "Select suite ensuite bathroom with jetted jacuzzi bathtub and water heater",
  label: "Jacuzzi Option",
};

const KITCHEN_SLIDE: RoomPhotoSlide = {
  url: "/images/rooms/room-kitchenette.jpg",
  alt: "Private kitchenette with marble countertop and geometric tiles",
  label: "Kitchenette",
};

const CATEGORY_META: Record<
  RoomCategorySlug,
  { photos: RoomPhotoSlide[]; floorRange: string }
> = {
  "2-in-1-standard": {
    photos: [
      {
        url: "/images/rooms/room-2in1-standard.jpg",
        alt: "Tewu Hospitality 2 in 1 Standard room with twin walnut beds and marble tiles",
        label: "Bedroom",
      },
      ENSUITE_SLIDE,
    ],
    floorRange: "Ground – 5th Floor",
  },
  "1-in-1-standard": {
    photos: [
      {
        url: "/images/rooms/room-1in1.jpg",
        alt: "Tewu Hospitality 1 in 1 Standard private room with walnut wardrobe and AC",
        label: "Bedroom",
      },
      JACUZZI_SLIDE,
    ],
    floorRange: "Ground & 1st Floor",
  },
  "2-in-1-standard-kitchen": {
    photos: [
      {
        url: "/images/rooms/room-2in1-standard.jpg",
        alt: "Tewu Hospitality 2 in 1 Standard suite with private kitchen",
        label: "Bedroom",
      },
      KITCHEN_SLIDE,
      ENSUITE_SLIDE,
    ],
    floorRange: "3rd – 5th Floor",
  },
  "1-in-1-standard-kitchen": {
    photos: [
      {
        url: "/images/rooms/room-1in1.jpg",
        alt: "Tewu Hospitality 1 in 1 Studio room with private kitchenette",
        label: "Bedroom",
      },
      KITCHEN_SLIDE,
      ENSUITE_SLIDE,
    ],
    floorRange: "3rd – 5th Floor",
  },
  "2-in-1-big-kitchen": {
    photos: [
      {
        url: "/images/rooms/room-2in1-big.jpg",
        alt: "Tewu Hospitality spacious 2 in 1 Big Room with marble floor and dual fans",
        label: "Bedroom",
      },
      KITCHEN_SLIDE,
      ENSUITE_SLIDE,
      JACUZZI_SLIDE,
    ],
    floorRange: "4th & 5th Floor",
  },
};

export default async function LandingPage() {
  const [rawCategories, settings] = await Promise.all([
    svcGetCategoryAvailability(),
    svcGetSettings(),
  ]);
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
    photos: CATEGORY_META[c.slug].photos,
    floorRange: CATEGORY_META[c.slug].floorRange,
  }));

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <EditorialHeader />

      <main className="flex-1">
        {/* Full-Bleed Architectural Residence Hero */}
        <section className="relative min-h-[84dvh] sm:min-h-[88dvh] flex flex-col justify-end overflow-hidden bg-[#0A1820]">
          <Image
            src="/images/rooms/exterior-front-night.jpg"
            alt="Tewu Hospitality student residence illuminated at night on Kinshasha Avenue, Accra"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[14%_30%] sm:object-[25%_32%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/75" />

          <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 pb-6 pt-28 sm:px-8 sm:pb-12 sm:pt-32 space-y-6 sm:space-y-8">
            <div className="max-w-2xl space-y-2.5 sm:space-y-3 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#EBD2A4]">
                Kinshasha Avenue · Accra
              </p>
              <h1 className="font-heading text-[clamp(2.125rem,8vw,3.75rem)] font-extrabold tracking-[-0.03em] leading-[1.06]">
                Your home away from home in Accra.
              </h1>
            </div>

            {/* Warm Ivory Architectural Availability Dock */}
            <div className="rounded-[18px] bg-[#FAF6EF]/96 backdrop-blur-md p-4 sm:p-5 text-[#1B2321] shadow-[0_20px_50px_rgba(0,0,0,0.24)] grid grid-cols-2 gap-x-4 gap-y-3.5 lg:grid-cols-12 lg:items-center">
              <div className="col-span-1 lg:col-span-3 lg:border-r lg:border-[#DFD6C5] lg:pr-4">
                <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] text-[#4B5955]">
                  UPSA Academic Calendar
                </p>
                <p className="mt-0.5 font-heading text-[13px] sm:text-sm font-bold text-[#1B2321]">
                  {settings.activeSemesterName}
                </p>
              </div>
              <div className="col-span-1 lg:col-span-3 lg:border-r lg:border-[#DFD6C5] lg:pr-4">
                <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] text-[#4B5955]">
                  Live Availability
                </p>
                <p className="mt-0.5 font-heading text-[13px] sm:text-sm font-bold text-[#0E4A46] tabular-nums">
                  {totalFree} of 150 beds
                </p>
              </div>
              <div className="col-span-2 flex items-center justify-between border-t border-[#DFD6C5]/80 pt-3 lg:col-span-3 lg:block lg:border-t-0 lg:border-r lg:border-[#DFD6C5] lg:pt-0 lg:pr-4">
                <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] text-[#4B5955]">
                  Rates From
                </p>
                <p className="lg:mt-0.5 font-heading text-sm font-bold text-[#1B2321] tabular-nums">
                  GH₵ 10,000.00
                </p>
              </div>
              <div className="col-span-2 lg:col-span-3 flex lg:justify-end">
                <Link
                  href="/register"
                  className="w-full lg:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors active:scale-[0.98]"
                >
                  <span>Book a bed</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Room Showcase */}
        <RoomShowcase categories={showcaseCategories} />

        {/* About Us */}
        <section id="about" className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 relative aspect-[4/3] overflow-hidden rounded-[16px] bg-[#F2ECE0]">
              <Image
                src="/images/rooms/lobby-reception.jpg"
                alt="24/7 Reception and Porter Desk in the marble lobby at Tewu Hospitality on Kinshasha Avenue"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            <div className="lg:col-span-6 space-y-5 lg:pl-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
                About Us
              </p>
              <h2 className="font-heading text-[clamp(1.625rem,5vw,2.35rem)] font-extrabold text-[#1B2321] leading-[1.12]">
                A quiet student residence on Kinshasha Avenue.
              </h2>
              <p className="text-[15px] sm:text-base text-[#4B5955] leading-relaxed">
                Tewu Hospitality has 79 ensuite rooms across six floors (with glass walk-in shower or jacuzzi bath options), a passenger lift from the car park, 24/7 porters, a standby generator, and a conference room. On-site laundry, common kitchen, study room, and Wi-Fi are coming soon. All semester stays run under the UPSA academic calendar.
              </p>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 border-y border-[#DFD6C5] py-4 sm:py-5">
                <div>
                  <p className="font-heading text-xl sm:text-2xl font-extrabold text-[#0E4A46] tabular-nums">79</p>
                  <p className="text-[11px] sm:text-xs text-[#4B5955]">Ensuite rooms</p>
                </div>
                <div>
                  <p className="font-heading text-xl sm:text-2xl font-extrabold text-[#0E4A46] tabular-nums">6</p>
                  <p className="text-[11px] sm:text-xs text-[#4B5955]">Residence floors</p>
                </div>
                <div>
                  <p className="font-heading text-xl sm:text-2xl font-extrabold text-[#0E4A46]">24/7</p>
                  <p className="text-[11px] sm:text-xs text-[#4B5955]">Porter &amp; security</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 pt-1">
                <Link
                  href="/register"
                  className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                >
                  <span>Reserve a room</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center rounded-full border border-[#DFD6C5] bg-white px-5 py-2.5 text-sm font-semibold text-[#1B2321] hover:border-[#0E4A46] transition-colors"
                >
                  Schedule a visit
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How to apply */}
        <section className="border-y border-[#DFD6C5] bg-white/60">
          <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">How to apply</p>
                <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">Get a room in 4 simple steps.</h2>
              </div>
              <Link href="/how-to-apply" className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0E4A46] hover:text-[#B34E28]">
                Full guide →
              </Link>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { n: "1", t: "Create account", d: "Register with your student and contact details." },
                { n: "2", t: "Request quote", d: "Choose a room type and submit your request." },
                { n: "3", t: "Pay & confirm", d: "Pay by bank transfer/deposit using your Quote # and submit the reference." },
                { n: "4", t: "Get allocated", d: "Management confirms payment and assigns your room and bed." },
              ].map((s) => (
                <div key={s.n} className="rounded-[14px] border border-[#DFD6C5] bg-[#FAF6EF] p-5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0E4A46] text-xs font-bold text-white">{s.n}</span>
                  <p className="mt-3 font-heading text-base font-bold text-[#0E4A46]">{s.t}</p>
                  <p className="mt-1.5 text-sm leading-6 text-[#4B5955]">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Visual Gallery */}
        <section id="gallery" className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
                Gallery
              </p>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
                Inside Tewu Hospitality.
              </h2>
            </div>
            <Link
              href="/gallery"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0E4A46] hover:text-[#B34E28]"
            >
              View full gallery →
            </Link>
          </div>

          <GallerySlideshow />
        </section>

        {/* Contact Us & Live Google Map */}
        <section id="contact" className="mx-auto max-w-[1240px] px-4 py-12 sm:py-14 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-[18px] bg-[#0E4A46] text-white grid lg:grid-cols-12">
            <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#EBD2A4]">
                  Contact Us · Kinshasha Avenue
                </p>
                <h2 className="font-heading text-[clamp(1.625rem,5vw,2.15rem)] font-extrabold leading-[1.12]">
                  Visit us on Kinshasha Avenue.
                </h2>

                <ul className="space-y-3 pt-2 text-sm text-white/90">
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-[#EBD2A4] shrink-0" aria-hidden="true" />
                    <span>Kinshasha Avenue, Accra, Ghana</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 text-[#EBD2A4] shrink-0" aria-hidden="true" />
                    <a href="tel:+233275599559" className="hover:underline">
                      +233 27 559 9559 (Client Service Desk · Call &amp; WhatsApp)
                    </a>
                  </li>
                </ul>

                <div className="space-y-2.5 pt-2">
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/90">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                      Standby Generator
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                      24/7 Porter Desk
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Car className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                      Car Park
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowUpDown className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                      Elevator
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Presentation className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                      Conference Room
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/75">
                    <span className="rounded-full bg-[#EBD2A4]/20 px-2.5 py-0.5 font-semibold text-[#EBD2A4]">
                      Coming Soon
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-[#EBD2A4]/80" aria-hidden="true" />
                      Study Room
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <UtensilsCrossed className="h-3.5 w-3.5 text-[#EBD2A4]/80" aria-hidden="true" />
                      Common Kitchen
                    </span>
                    <span>·</span>
                    <span>On-Site Laundry</span>
                    <span>·</span>
                    <span>Building Wi-Fi</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                >
                  <span>Reserve your bed</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="https://maps.app.goo.gl/8b1irWJBDijt8i5H6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white/12 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  <span>Get directions</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[280px] sm:min-h-[320px] lg:min-h-[380px] bg-[#0A3835]">
              <iframe
                title="Tewu Hospitality location on Kinshasha Avenue, Accra"
                src="https://maps.google.com/maps?q=5.637792,-0.165228&z=16&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full min-h-[280px] sm:min-h-[320px] lg:min-h-[380px] border-0"
              />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
