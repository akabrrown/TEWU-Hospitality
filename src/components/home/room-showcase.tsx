"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, BedDouble, Utensils } from "lucide-react";
import { formatGhs } from "@/lib/format";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

export interface ShowcaseCategory {
  id: string;
  slug: RoomCategorySlug;
  name: string;
  bedsPerRoom: number;
  hasKitchen: boolean;
  totalRooms: number;
  freeBeds: number;
  pricePesewas: number;
  photoUrl: string;
  photoAlt: string;
  floorRange: string;
}

type FilterKey = "all" | "private" | "shared" | "kitchen";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All rooms" },
  { key: "private", label: "Private (1 in 1)" },
  { key: "shared", label: "Shared (2 in 1)" },
  { key: "kitchen", label: "With kitchen" },
];

export function RoomShowcase({ categories }: { categories: ShowcaseCategory[] }) {
  const [filter, setFilter] = useState<FilterKey>("all");

  const visible = useMemo(() => {
    if (filter === "private") return categories.filter((c) => c.bedsPerRoom === 1);
    if (filter === "shared") return categories.filter((c) => c.bedsPerRoom === 2);
    if (filter === "kitchen") return categories.filter((c) => c.hasKitchen);
    return categories;
  }, [categories, filter]);

  return (
    <section id="rooms" className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            The Rooms
          </p>
          <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            Five spaces, one address.
          </h2>
        </div>

        {/* Clean Human Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter rooms by type"
          className="flex flex-wrap gap-1.5 rounded-[10px] border border-[#DFD6C5] bg-[#F2ECE0]/70 p-1"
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
                className={`min-h-[36px] rounded-[7px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#0E4A46] text-white"
                    : "text-[#4B5955] hover:text-[#1B2321]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((cat) => (
          <Link
            key={cat.id}
            href={`/register?category=${cat.slug}`}
            className="group flex flex-col focus-visible:rounded-[14px]"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[#F2ECE0]">
              <Image
                src={cat.photoUrl}
                alt={cat.photoAlt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute top-3 right-3 rounded-full bg-[#FAF6EF]/95 px-3 py-1 text-[11px] font-semibold text-[#1B2321] backdrop-blur-sm tabular-nums">
                {cat.freeBeds <= 6 ? `Only ${cat.freeBeds} left` : `${cat.freeBeds} beds open`}
              </div>
            </div>

            <div className="mt-3.5 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <h3 className="font-heading text-base font-bold text-[#1B2321] group-hover:text-[#0E4A46] transition-colors flex items-center gap-1">
                  <span className="truncate">{cat.name}</span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 text-[#B34E28]"
                    aria-hidden="true"
                  />
                </h3>
                <p className="flex items-center gap-2 text-xs text-[#4B5955]">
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
                <p className="font-heading text-base font-bold text-[#0E4A46] tabular-nums">
                  {formatGhs(cat.pricePesewas)}
                </p>
                <p className="text-[11px] text-[#4B5955]">per period</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
