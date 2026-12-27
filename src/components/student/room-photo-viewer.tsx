"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface RoomViewerSlide {
  url: string;
  alt: string;
  label: string;
}

export function RoomPhotoViewer({
  slides,
  kicker,
  title,
}: {
  slides: RoomViewerSlide[];
  kicker: string;
  title: string;
}) {
  const [idx, setIdx] = useState(0);
  const current = slides[idx] ?? slides[0]!;

  return (
    <div className="relative lg:col-span-5 min-h-[260px] sm:min-h-[300px] bg-[#0E4A46] select-none">
      <Image
        src={current.url}
        alt={current.alt}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 42vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

      {/* Top-Left Interactive Space Switcher Pills */}
      {slides.length > 1 && (
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-full bg-black/45 p-1 backdrop-blur-md">
            {slides.map((s, i) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setIdx(i)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                  i === idx
                    ? "bg-[#FAF6EF] text-[#0E4A46]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous room photo"
              onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next room photo"
              onClick={() => setIdx((i) => (i + 1) % slides.length)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 right-4 text-white">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#EBD2A4]">{kicker}</p>
        <p className="font-heading text-2xl font-bold">{title}</p>
      </div>
    </div>
  );
}
