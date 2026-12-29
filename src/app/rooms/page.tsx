import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { svcGetCategoryAvailability, svcGetSettings } from "@/lib/data/service";
import { FLOORS, TEWU_ROOMS, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import { EditorialHeader } from "@/components/home/editorial-header";
import { RoomShowcase, type RoomPhotoSlide, type ShowcaseCategory } from "@/components/home/room-showcase";
import { SiteFooter } from "@/components/ui/footer";
import { formatGhs } from "@/lib/format";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Rooms & Rates",
  description:
    "Explore all 5 room categories, 79 ensuite rooms, and live bed availability at Tewu Hospitality on Kinshasha Avenue, Accra.",
};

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
        alt: "Tewu Hospitality 2 in 1 Standard room with twin walnut beds",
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
        alt: "Tewu Hospitality 1 in 1 Studio room with kitchenette",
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
        alt: "Tewu Hospitality spacious 2 in 1 Big Room with kitchen",
        label: "Bedroom",
      },
      KITCHEN_SLIDE,
      ENSUITE_SLIDE,
      JACUZZI_SLIDE,
    ],
    floorRange: "4th & 5th Floor",
  },
};

export default async function RoomsPage() {
  const [rawCategories, settings] = await Promise.all([
    svcGetCategoryAvailability(),
    svcGetSettings(),
  ]);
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

  const floorBreakdown = FLOORS.map((f) => {
    const rooms = TEWU_ROOMS.filter((r) => r.floor === f.name);
    const beds = rooms.reduce((s, r) => s + r.capacity, 0);
    return { floor: f.name, rooms: rooms.length, beds };
  });

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <EditorialHeader />

      <main className="flex-1 pt-24 sm:pt-32">
        <section className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Kinshasha Avenue · {settings.activeSemesterName}
          </p>
          <h1 className="mt-2 font-heading text-[clamp(1.875rem,6.5vw,3rem)] font-extrabold text-[#1B2321] max-w-2xl leading-[1.08]">
            79 ensuite rooms across six quiet floors.
          </h1>
        </section>

        <RoomShowcase categories={showcaseCategories} />

        {/* Clean Rate & Floor Overview */}
        <section className="mx-auto max-w-[1240px] px-4 pb-16 sm:px-6 lg:px-8 grid gap-6 sm:gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-[#0E4A46] mb-4">
              Rate Comparison
            </h2>

            {/* Mobile Stacked Rate Cards */}
            <ul className="space-y-2.5 sm:hidden">
              {rawCategories.map((c) => (
                <li
                  key={c.id}
                  className="rounded-[12px] border border-[#DFD6C5]/80 bg-[#FAF6EF]/70 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-bold text-[#1B2321] leading-snug">
                      {c.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5955]">
                      {c.hasKitchen ? "Private kitchenette" : "Standard"} · {c.totalRooms} rooms
                    </p>
                  </div>
                  <span className="shrink-0 font-heading text-sm font-extrabold text-[#0E4A46] tabular-nums">
                    {formatGhs(c.pricePesewas)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Desktop & Tablet Comparison Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DFD6C5] text-xs uppercase text-[#4B5955]">
                  <tr>
                    <th className="py-2.5 pr-3">Category</th>
                    <th className="py-2.5 pr-3">Kitchen</th>
                    <th className="py-2.5 pr-3 text-right">Rooms</th>
                    <th className="py-2.5 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE0]">
                  {rawCategories.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-3 font-semibold">{c.name}</td>
                      <td className="py-3 pr-3 text-xs text-[#4B5955]">
                        {c.hasKitchen ? "Private kitchenette" : "Standard"}
                      </td>
                      <td className="py-3 pr-3 text-right tabular-nums">{c.totalRooms}</td>
                      <td className="py-3 text-right font-heading font-bold text-[#0E4A46] tabular-nums">
                        {formatGhs(c.pricePesewas)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[14px] border border-[#DFD6C5] bg-white p-6 flex flex-col justify-between gap-6">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#0E4A46] mb-4">
                Building Floor Plan
              </h2>
              <ul className="divide-y divide-[#F2ECE0] text-sm">
                {floorBreakdown.map((f) => (
                  <li key={f.floor} className="flex items-center justify-between py-2.5">
                    <span className="font-medium">{f.floor}</span>
                    <span className="text-xs text-[#4B5955] tabular-nums">
                      {f.rooms} rooms · {f.beds} beds
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-6 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
            >
              <span>Apply &amp; Reserve Your Bed</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
