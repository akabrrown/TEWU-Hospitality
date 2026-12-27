"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type GalleryCategory = "all" | "rooms" | "kitchens" | "spaces" | "exterior";

export interface GalleryPhoto {
  id: string;
  url: string;
  title: string;
  caption: string;
  category: Exclude<GalleryCategory, "all">;
}

const PHOTOS: GalleryPhoto[] = [
  {
    id: "ext-night",
    url: "/images/rooms/exterior-front-night.jpg",
    title: "Tewu Hospitality · Night Facade",
    caption: "Illuminated blue TEWU HOSPITALITY signage, stone column sconces, and glass lobby on Kinshasha Avenue",
    category: "exterior",
  },
  {
    id: "ext-day",
    url: "/images/rooms/exterior-front-day.jpg",
    title: "Residence Front Facade · Daytime",
    caption: "Double-height blue-tinted glass lobby, stone-clad pillars, and upper balconies",
    category: "exterior",
  },
  {
    id: "ext-court",
    url: "/images/rooms/exterior-courtyard.jpg",
    title: "Main Entrance Stairs & Accessible Ramp",
    caption: "Paved herringbone forecourt with stainless-steel and glass railings",
    category: "exterior",
  },
  {
    id: "ext-comp",
    url: "/images/rooms/exterior-compound.jpg",
    title: "Secured Compound & 24/7 Gatehouse",
    caption: "Electric-fenced perimeter wall, paved compound, and staffed security post",
    category: "exterior",
  },
  {
    id: "ext-gen",
    url: "/images/rooms/exterior-generator.jpg",
    title: "Super Silent Standby Generator",
    caption: "65 dB standby generator with automatic changeover when power goes out",
    category: "exterior",
  },
  {
    id: "lob-1",
    url: "/images/rooms/lobby-reception.jpg",
    title: "24/7 Reception & Porter Desk",
    caption: "Double-height marble lobby with around-the-clock porter desk and visitor verification",
    category: "spaces",
  },
  {
    id: "lob-2",
    url: "/images/rooms/lobby-elevator.jpg",
    title: "Passenger Elevator & Basement Access",
    caption: "Stainless-steel lift serving all six floors and direct access to the car park",
    category: "spaces",
  },
  {
    id: "lob-3",
    url: "/images/rooms/lobby-lounge.jpg",
    title: "Main Lobby & Entrance Lounge",
    caption: "Polished black-veined marble reception hall with glass entrance and seating nook",
    category: "exterior",
  },
  {
    id: "rm-1",
    url: "/images/rooms/room-1in1.jpg",
    title: "1 in 1 Standard Room",
    caption: "Private single occupancy with walnut wardrobe, AC, and marble tiles",
    category: "rooms",
  },
  {
    id: "rm-2",
    url: "/images/rooms/room-2in1-standard.jpg",
    title: "2 in 1 Standard Room",
    caption: "Two individual walnut beds, bedside nightstand, and ensuite bath",
    category: "rooms",
  },
  {
    id: "rm-4",
    url: "/images/rooms/room-2in1-big.jpg",
    title: "2 in 1 Big Room with Kitchen",
    caption: "Spacious 4th and 5th floor suite with dual ceiling fans and marble floor",
    category: "rooms",
  },
  {
    id: "kit-1",
    url: "/images/rooms/room-kitchenette.jpg",
    title: "Private In-Room Kitchenette",
    caption: "Sleek upper-floor kitchenette with marble counter and sink (3rd–5th Floor)",
    category: "kitchens",
  },
  {
    id: "ens-1",
    url: "/images/rooms/room-ensuite.jpg",
    title: "Private Ensuite Walk-In Shower",
    caption: "Frameless glass walk-in shower, stone-veined tiles, and electric water heater",
    category: "rooms",
  },
  {
    id: "jac-1",
    url: "/images/rooms/bath-jacuzzi-stone.jpg",
    title: "Whirlpool Bathtub Suite · Warm Stone",
    caption: "Jetted whirlpool tub with headrest, warm ceramic stone tiling, and hot water heater",
    category: "rooms",
  },
  {
    id: "jac-2",
    url: "/images/rooms/bath-jacuzzi-slate.jpg",
    title: "Corner Whirlpool Suite · Charcoal Slate",
    caption: "Corner jetted whirlpool tub framed in dark slate and crisp white ceramic tile",
    category: "rooms",
  },
  {
    id: "sp-1",
    url: "/images/rooms/corridor-main.jpg",
    title: "Residence Corridor · Daytime",
    caption: "Marble-tiled hallways with signature emerald LED cove lighting",
    category: "spaces",
  },
  {
    id: "sp-3",
    url: "/images/rooms/corridor-evening.jpg",
    title: "Residence Corridor · Evening Ambient",
    caption: "24/7 illuminated emerald cove lighting backed by standby generator",
    category: "spaces",
  },
];

const TABS: { key: GalleryCategory; label: string }[] = [
  { key: "all", label: "All Photos" },
  { key: "rooms", label: "Rooms & Baths" },
  { key: "kitchens", label: "Kitchenettes" },
  { key: "spaces", label: "Lobby & Spaces" },
  { key: "exterior", label: "Entrance" },
];

export function PhotoGallery() {
  const [tab, setTab] = useState<GalleryCategory>("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visible = useMemo(
    () => (tab === "all" ? PHOTOS : PHOTOS.filter((p) => p.category === tab)),
    [tab]
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") setActiveIndex((i) => (i === null ? null : (i + 1) % visible.length));
      if (e.key === "ArrowLeft") setActiveIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, visible.length]);

  const activePhoto = activeIndex !== null ? visible[activeIndex] : null;

  return (
    <div className="space-y-7 sm:space-y-8">
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
        <div
          role="tablist"
          aria-label="Filter gallery"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#F2ECE0]/80 p-1 whitespace-nowrap"
        >
          {TABS.map((t) => {
            const selected = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setTab(t.key);
                  setActiveIndex(null);
                }}
                className={`min-h-[38px] shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  selected ? "bg-[#0E4A46] text-white shadow-xs" : "text-[#4B5955] hover:text-[#1B2321]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((photo, idx) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group text-left focus-visible:rounded-[14px]"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[#F2ECE0]">
              <Image
                src={photo.url}
                alt={photo.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </div>
            <p className="mt-2.5 font-heading text-sm font-bold text-[#1B2321] group-hover:text-[#0E4A46]">
              {photo.title}
            </p>
            <p className="text-xs text-[#4B5955]">{photo.caption}</p>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl space-y-3"
          >
            <div className="flex items-center justify-between text-white">
              <div>
                <p className="font-heading text-base font-bold">{activePhoto.title}</p>
                <p className="text-xs text-white/75">{activePhoto.caption}</p>
              </div>
              <button
                type="button"
                aria-label="Close gallery lightbox"
                onClick={() => setActiveIndex(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-black">
              <Image
                src={activePhoto.url}
                alt={activePhoto.title}
                fill
                sizes="90vw"
                className="object-cover"
              />
            </div>

            <div className="flex items-center justify-between text-white">
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex - 1 + visible.length) % visible.length)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-semibold hover:bg-white/25"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <span className="text-xs tabular-nums text-white/80">
                {activeIndex + 1} / {visible.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex + 1) % visible.length)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-semibold hover:bg-white/25"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
