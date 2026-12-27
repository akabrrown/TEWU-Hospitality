"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, X } from "lucide-react";

type FilterGroup = "all" | "lobby" | "suites" | "exterior";

interface SlideItem {
  url: string;
  title: string;
  caption: string;
  tag: string;
  group: Exclude<FilterGroup, "all">;
}

const SLIDES: SlideItem[] = [
  {
    url: "/images/rooms/lobby-lounge.jpg",
    title: "Main Lobby & Entrance Lounge",
    caption: "Black-veined marble reception hall with glass entrance and seating nook",
    tag: "Lobby",
    group: "lobby",
  },
  {
    url: "/images/rooms/lobby-reception.jpg",
    title: "24/7 Reception & Porter Desk",
    caption: "Staffed front desk for key handover, check-in, and verified visitor entry",
    tag: "Front Desk",
    group: "lobby",
  },
  {
    url: "/images/rooms/lobby-elevator.jpg",
    title: "Passenger Elevator & Car Park Access",
    caption: "Lift connecting the car park to all six residence floors",
    tag: "Access",
    group: "lobby",
  },
  {
    url: "/images/rooms/exterior-front-day.jpg",
    title: "Residence Front Facade · Daytime",
    caption: "Double-height glass lobby, stone columns, and upper balconies on Kinshasha Avenue",
    tag: "Exterior",
    group: "exterior",
  },
  {
    url: "/images/rooms/room-ensuite.jpg",
    title: "Standard Ensuite · Glass Walk-In Shower",
    caption: "Frameless glass walk-in shower, stone-veined tiles, and electric water heater",
    tag: "Washroom",
    group: "suites",
  },
  {
    url: "/images/rooms/bath-jacuzzi-slate.jpg",
    title: "Jacuzzi Suite · Charcoal Slate",
    caption: "Select ensuite option with corner jetted jacuzzi bathtub and water heater",
    tag: "Jacuzzi",
    group: "suites",
  },
  {
    url: "/images/rooms/bath-jacuzzi-stone.jpg",
    title: "Jacuzzi Suite · Warm Stone",
    caption: "Select ensuite option with jetted jacuzzi bath in warm stone tiling",
    tag: "Jacuzzi",
    group: "suites",
  },
  {
    url: "/images/rooms/room-kitchenette.jpg",
    title: "Private In-Room Kitchenette",
    caption: "Marble counter and sink available on 3rd to 5th floor suites",
    tag: "Kitchenette",
    group: "suites",
  },
  {
    url: "/images/rooms/corridor-main.jpg",
    title: "Residence Corridors",
    caption: "Marble hallways with emerald LED cove lighting across every floor",
    tag: "Floors",
    group: "lobby",
  },
  {
    url: "/images/rooms/exterior-compound.jpg",
    title: "Secured Compound & 24/7 Gatehouse",
    caption: "Electric-fenced perimeter wall, paved forecourt, and staffed security post",
    tag: "Security",
    group: "exterior",
  },
  {
    url: "/images/rooms/exterior-generator.jpg",
    title: "Super Silent Standby Generator",
    caption: "65 dB standby generator with automatic changeover when power goes out",
    tag: "Power",
    group: "exterior",
  },
];

const FILTER_TABS: { key: FilterGroup; label: string }[] = [
  { key: "all", label: "All Spaces" },
  { key: "lobby", label: "Lobby & Access" },
  { key: "suites", label: "Suites & Baths" },
  { key: "exterior", label: "Exterior & Power" },
];

const INTERVAL_MS = 5500;

export function GallerySlideshow() {
  const [group, setGroup] = useState<FilterGroup>("all");
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const visible = useMemo(
    () => (group === "all" ? SLIDES : SLIDES.filter((s) => s.group === group)),
    [group]
  );

  const safeIdx = index % visible.length;
  const current = visible[safeIdx]!;
  const prevIdx = (safeIdx - 1 + visible.length) % visible.length;
  const nextIdx = (safeIdx + 1) % visible.length;
  const prevSlide = visible[prevIdx]!;
  const nextSlide = visible[nextIdx]!;
  const isPlaying = autoPlay && !hovered && !lightboxOpen;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % visible.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, visible.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % visible.length);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + visible.length) % visible.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, visible.length]);

  function goPrev() {
    setAutoPlay(false);
    setIndex((i) => (i - 1 + visible.length) % visible.length);
  }

  function goNext() {
    setAutoPlay(false);
    setIndex((i) => (i + 1) % visible.length);
  }

  function selectGroup(nextGroup: FilterGroup) {
    setGroup(nextGroup);
    setIndex(0);
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (delta < -36) goNext();
    else if (delta > 36) goPrev();
  }

  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative overflow-hidden rounded-[24px] sm:rounded-[28px] bg-[#081C1B] p-4 sm:p-6 lg:p-8 text-white shadow-[0_28px_70px_rgba(8,28,27,0.28)] border border-white/10"
      >
        {/* Ambient Color-Bleed Backdrop derived from active photo */}
        <div className="pointer-events-none absolute inset-0 opacity-30 blur-3xl scale-110 transition-all duration-700">
          <Image
            key={`bg-${current.url}`}
            src={current.url}
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#081C1B]/85 via-[#081C1B]/72 to-[#081C1B]/95" />

        <div className="relative z-10 space-y-5">
          {/* Top Control Bar: Category Filter Pills + Live Index & Play/Pause */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter residence showcase"
              className="-mx-1 px-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            >
              {FILTER_TABS.map((t) => {
                const active = group === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectGroup(t.key)}
                    className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-all duration-200 ${
                      active
                        ? "bg-[#FAF6EF] text-[#081C1B] shadow-sm"
                        : "bg-white/10 text-white/75 hover:bg-white/18 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <span className="font-mono text-xs font-semibold tracking-wider text-[#EBD2A4] tabular-nums">
                {String(safeIdx + 1).padStart(2, "0")} / {String(visible.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                aria-label={autoPlay ? "Pause slideshow" : "Play slideshow"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 transition-colors"
              >
                {autoPlay ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Expand photo to full screen"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Spatial 3-Plane Stage: Left Peek · Center Ken-Burns Hero · Right Peek */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Left Depth Peek (Desktop lg+) */}
            <button
              type="button"
              onClick={goPrev}
              aria-label={`Previous: ${prevSlide.title}`}
              className="hidden lg:block lg:col-span-2 group relative aspect-[3/4] overflow-hidden rounded-[18px] border border-white/15 bg-black/40 opacity-50 scale-[0.94] hover:opacity-90 hover:scale-[0.98] transition-all duration-500 ease-out text-left"
            >
              <Image
                src={prevSlide.url}
                alt={prevSlide.title}
                fill
                sizes="18vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20" />
              <span className="absolute bottom-3 left-3 right-3 text-[11px] font-semibold text-white/90 line-clamp-2">
                ← {prevSlide.title}
              </span>
            </button>

            {/* Center Cinematic Active Frame */}
            <div
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              className="lg:col-span-8 relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-white/15 bg-black/50 shadow-[0_24px_60px_rgba(0,0,0,0.48)] select-none"
            >
              <Image
                key={current.url}
                src={current.url}
                alt={current.title}
                fill
                sizes="(max-width: 1024px) 100vw, 68vw"
                className="object-cover will-change-transform"
                style={{
                  animation: isPlaying
                    ? `tewuKenBurns ${INTERVAL_MS + 400}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`
                    : undefined,
                }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/10" />

              {/* Floating Tag */}
              <div className="absolute top-3.5 left-3.5 sm:top-5 sm:left-5">
                <span className="inline-flex items-center rounded-full border border-white/25 bg-black/45 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#EBD2A4] backdrop-blur-md">
                  {current.tag}
                </span>
              </div>

              {/* Tactile Prev / Next Controls */}
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-md hover:bg-[#FAF6EF] hover:text-[#081C1B] active:scale-95 transition-all"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-md hover:bg-[#FAF6EF] hover:text-[#081C1B] active:scale-95 transition-all"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

              {/* Animated Masked Caption Reveal */}
              <div
                key={`cap-${current.url}`}
                className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6"
                style={{ animation: "tewuCaptionUp 420ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
              >
                <p className="font-heading text-lg sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
                  {current.title}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-xl">
                  {current.caption}
                </p>
              </div>
            </div>

            {/* Right Depth Peek (Desktop lg+) */}
            <button
              type="button"
              onClick={goNext}
              aria-label={`Next: ${nextSlide.title}`}
              className="hidden lg:block lg:col-span-2 group relative aspect-[3/4] overflow-hidden rounded-[18px] border border-white/15 bg-black/40 opacity-50 scale-[0.94] hover:opacity-90 hover:scale-[0.98] transition-all duration-500 ease-out text-left"
            >
              <Image
                src={nextSlide.url}
                alt={nextSlide.title}
                fill
                sizes="18vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20" />
              <span className="absolute bottom-3 left-3 right-3 text-[11px] font-semibold text-white/90 line-clamp-2">
                {nextSlide.title} →
              </span>
            </button>
          </div>

          {/* Segmented Timeline Progress Bar */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {visible.map((slide, i) => {
              const isPast = i < safeIdx;
              const isActive = i === safeIdx;
              return (
                <button
                  key={`prog-${slide.url}`}
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    setAutoPlay(false);
                    setIndex(i);
                  }}
                  className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/15 cursor-pointer"
                >
                  {isPast && <span className="absolute inset-0 bg-[#EBD2A4]" />}
                  {isActive && (
                    <span
                      key={`fill-${safeIdx}-${isPlaying}`}
                      className="absolute inset-0 origin-left bg-[#EBD2A4]"
                      style={{
                        animation: isPlaying
                          ? `tewuProgressBar ${INTERVAL_MS}ms linear forwards`
                          : undefined,
                        transform: isPlaying ? undefined : "scaleX(1)",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Sleek Dark Filmstrip Thumbnails */}
          <div className="-mx-1 px-1 flex gap-2.5 overflow-x-auto pb-0.5 no-scrollbar">
            {visible.map((slide, i) => {
              const active = i === safeIdx;
              return (
                <button
                  key={slide.url}
                  type="button"
                  aria-label={`View ${slide.title}`}
                  onClick={() => {
                    setAutoPlay(false);
                    setIndex(i);
                  }}
                  className={`relative h-14 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-[10px] border transition-all duration-300 ${
                    active
                      ? "border-[#EBD2A4] scale-[1.03] opacity-100 shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
                      : "border-white/15 opacity-50 hover:opacity-90"
                  }`}
                >
                  <Image
                    src={slide.url}
                    alt={slide.title}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-Screen Cinema Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 sm:p-8 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close full-screen view"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <div className="relative w-full max-w-5xl space-y-3">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-black">
              <Image
                src={current.url}
                alt={current.title}
                fill
                sizes="95vw"
                className="object-contain"
              />
            </div>
            <div className="text-center text-white">
              <p className="font-heading text-lg font-bold">{current.title}</p>
              <p className="text-xs sm:text-sm text-white/75">{current.caption}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </>
  );
}
