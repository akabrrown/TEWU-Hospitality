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
    id: "ext-1",
    url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=85",
    title: "Residence Facade",
    caption: "Six-floor residence on Kinshasha Avenue, Accra",
    category: "exterior",
  },
  {
    id: "rm-1",
    url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85",
    title: "1 in 1 Standard Room",
    caption: "Private single occupancy with natural daylight",
    category: "rooms",
  },
  {
    id: "rm-2",
    url: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=85",
    title: "2 in 1 Standard Room",
    caption: "Two individual beds, study desks, and ensuite bath",
    category: "rooms",
  },
  {
    id: "kit-1",
    url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=85",
    title: "2 in 1 Suite with Kitchen",
    caption: "Upper-floor shared suite with private kitchenette",
    category: "kitchens",
  },
  {
    id: "kit-2",
    url: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=85",
    title: "In-Room Kitchenette",
    caption: "Available on 3rd, 4th, and 5th floor categories",
    category: "kitchens",
  },
  {
    id: "rm-3",
    url: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85",
    title: "1 in 1 Studio with Kitchen",
    caption: "Self-contained private studio for quiet semesters",
    category: "rooms",
  },
  {
    id: "rm-4",
    url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85",
    title: "2 in 1 Big Room with Kitchen",
    caption: "Oversized 4th and 5th floor suite",
    category: "rooms",
  },
  {
    id: "sp-1",
    url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=85",
    title: "Study Corridor & Lounge",
    caption: "Fiber Wi-Fi and standby generator power",
    category: "spaces",
  },
  {
    id: "sp-2",
    url: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=1200&q=85",
    title: "On-Site Laundry",
    caption: "Drop off and track wash status from your phone",
    category: "spaces",
  },
];

const TABS: { key: GalleryCategory; label: string }[] = [
  { key: "all", label: "All Photos" },
  { key: "rooms", label: "Rooms" },
  { key: "kitchens", label: "Kitchenettes" },
  { key: "spaces", label: "Study & Laundry" },
  { key: "exterior", label: "Building" },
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
