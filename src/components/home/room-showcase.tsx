"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, BedDouble, ChevronLeft, ChevronRight, Utensils } from "lucide-react";
import { formatGhs } from "@/lib/format";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

export interface RoomPhotoSlide {
  url: string;
  alt: string;
  label: string;
}

export interface ShowcaseCategory {
  id: string;
  slug: RoomCategorySlug;
  name: string;
  bedsPerRoom: number;
  hasKitchen: boolean;
  totalRooms: number;
  freeBeds: number;
  pricePesewas: number;
  photos: RoomPhotoSlide[];
  floorRange: string;
}

type FilterKey = "all" | "private" | "shared" | "kitchen";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All rooms" },
  { key: "private", label: "Private (1 in 1)" },
  { key: "shared", label: "Shared (2 in 1)" },
  { key: "kitchen", label: "With kitchen" },
];

function RoomCard({ cat }: { cat: ShowcaseCategory }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const slides = cat.photos;
  const current = slides[slideIdx] ?? slides[0]!;
  const hasMultiple = slides.length > 1;

  function prev(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSlideIdx((i) => (i - 1 + slides.length) % slides.length);
  }

  function next(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSlideIdx((i) => (i + 1) % slides.length);
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || !hasMultiple) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta < -32) {
      setSlideIdx((i) => (i + 1) % slides.length);
    } else if (delta > 32) {
      setSlideIdx((i) => (i - 1 + slides.length) % slides.length);
    }
  }

  return (
    <article className="group flex flex-col">
      {/* Multi-Photo Swipeable Frame */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-[#F2ECE0] select-none"
      >
        <Link
          href={`/register?category=${cat.slug}`}
          aria-label={`Reserve ${cat.name}`}
          className="block h-full w-full"
        >
          <Image
            src={current.url}
            alt={current.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Availability Pill */}
        <div className="pointer-events-none absolute top-3 right-3 rounded-full bg-[#FAF6EF]/95 px-3 py-1 text-[11px] font-semibold text-[#1B2321] backdrop-blur-sm tabular-nums shadow-xs">
          {cat.freeBeds <= 6 ? `Only ${cat.freeBeds} left` : `${cat.freeBeds} beds open`}
        </div>

        {/* Active Space Label Pill (Bedroom / Kitchenette / Ensuite) */}
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#0E4A46]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF6EF] backdrop-blur-md">
          {current.label}
        </div>

        {/* Prev / Next Controls */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label={`Previous photo of ${cat.name}`}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-white/75 bg-[#FAF6EF]/88 text-[#0E4A46] shadow-md backdrop-blur-md transition-all sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:bg-white active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={`Next photo of ${cat.name}`}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-white/75 bg-[#FAF6EF]/88 text-[#0E4A46] shadow-md backdrop-blur-md transition-all sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:bg-white active:scale-95"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Dot Indicators */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/35 px-2 py-1 backdrop-blur-sm">
              {slides.map((s, i) => (
                <button
                  key={s.label}
                  type="button"
                  aria-label={`Show ${s.label} photo`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSlideIdx(i);
                  }}
                  className={`h-1.5 rounded-full transition-all ${
                    i === slideIdx ? "w-4 bg-white" : "w-1.5 bg-white/55 hover:bg-white/85"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Meta */}
      <Link
        href={`/register?category=${cat.slug}`}
        className="mt-3.5 flex items-start justify-between gap-3 focus-visible:rounded-[8px]"
      >
        <div className="space-y-1 min-w-0">
          <h3 className="font-heading text-[15px] sm:text-base font-bold text-[#1B2321] group-hover:text-[#0E4A46] transition-colors flex items-start gap-1 leading-snug">
            <span className="line-clamp-2">{cat.name}</span>
            <ArrowUpRight
              className="mt-0.5 h-4 w-4 shrink-0 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-[#B34E28]"
              aria-hidden="true"
            />
          </h3>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B5955]">
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
              {cat.bedsPerRoom === 1 ? "Private" : "2 beds"}
            </span>
            <span>·</span>
            <span>{cat.floorRange}</span>
            {cat.hasKitchen && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-[#0E4A46] font-medium">
                  <Utensils className="h-3 w-3" aria-hidden="true" />
                  Kitchen
                </span>
              </>
            )}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-heading text-[15px] sm:text-base font-extrabold text-[#0E4A46] tabular-nums">
            {formatGhs(cat.pricePesewas)}
          </p>
          <p className="text-[11px] text-[#4B5955]">per period</p>
        </div>
      </Link>
    </article>
  );
}

export function RoomShowcase({ categories }: { categories: ShowcaseCategory[] }) {
  const [filter, setFilter] = useState<FilterKey>("all");

  const visible = useMemo(() => {
    if (filter === "private") return categories.filter((c) => c.bedsPerRoom === 1);
    if (filter === "shared") return categories.filter((c) => c.bedsPerRoom === 2);
    if (filter === "kitchen") return categories.filter((c) => c.hasKitchen);
    return categories;
  }, [categories, filter]);

  return (
    <section id="rooms" className="mx-auto max-w-[1240px] px-4 py-12 sm:py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-7 sm:mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            The Rooms
          </p>
          <h2 className="mt-1 font-heading text-[clamp(1.5rem,4.5vw,2.1rem)] font-extrabold text-[#1B2321]">
            Five spaces, one address.
          </h2>
        </div>

        {/* Single-Row Scrollable Filter Pills on Mobile */}
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
          <div
            role="tablist"
            aria-label="Filter rooms by type"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#F2ECE0]/80 p-1 whitespace-nowrap"
          >
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.key)}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#0E4A46] text-white shadow-xs"
                      : "text-[#4B5955] hover:text-[#1B2321]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((cat) => (
          <RoomCard key={cat.id} cat={cat} />
        ))}
      </div>
    </section>
  );
}
