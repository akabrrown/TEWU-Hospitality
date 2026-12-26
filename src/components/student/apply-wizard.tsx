"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { BedDouble, CheckCircle2, Loader2 } from "lucide-react";
import { formatGhs } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";
import type { AllocationMode } from "@/lib/domain/types";

interface CategoryOption {
  id: string;
  slug: string;
  name: string;
  bedsPerRoom: number;
  pricePesewas: number;
  freeBeds: number;
  description: string;
}

interface OpenRoomOption {
  id: string;
  roomNumber: string;
  floor: string;
  freeCount: number;
  beds: { id: string; bedNumber: string; state: string }[];
}

const CATEGORY_PHOTOS: Record<string, string> = {
  "2-in-1-standard":
    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=700&q=80",
  "1-in-1-standard":
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=700&q=80",
  "2-in-1-standard-kitchen":
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=700&q=80",
  "1-in-1-standard-kitchen":
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=700&q=80",
  "2-in-1-big-kitchen":
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=700&q=80",
};

const DRAFT_KEY = "tewu_application_draft_v1";

export function ApplyWizard({
  categories,
  hasActiveBooking,
  allocationMode,
}: {
  categories: CategoryOption[];
  hasActiveBooking: boolean;
  allocationMode: AllocationMode;
}) {
  const router = useRouter();
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug ?? "2-in-1-standard");
  const [floorPreference, setFloorPreference] = useState("any");
  const [selectedBedId, setSelectedBedId] = useState<string>("");
  const [openRooms, setOpenRooms] = useState<OpenRoomOption[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [notes, setNotes] = useState("");
  const [acceptHouseRules, setAcceptHouseRules] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          categorySlug?: string;
          floorPreference?: string;
          notes?: string;
        };
        if (parsed.categorySlug) setCategorySlug(parsed.categorySlug);
        if (parsed.floorPreference) setFloorPreference(parsed.floorPreference);
        if (parsed.notes) setNotes(parsed.notes);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ categorySlug, floorPreference, notes })
      );
      setSavedAt("Draft saved");
    } catch {
      // Ignore storage errors
    }
  }, [categorySlug, floorPreference, notes]);

  useEffect(() => {
    if (allocationMode !== "student_picks") return;
    let cancelled = false;
    async function fetchOpenRooms() {
      setLoadingRooms(true);
      setSelectedBedId("");
      const res = await fetch(
        `/api/v1/rooms/available?categorySlug=${encodeURIComponent(categorySlug)}`
      );
      if (res.ok && !cancelled) {
        const json = await res.json();
        setOpenRooms(json.data.rooms);
      }
      if (!cancelled) setLoadingRooms(false);
    }
    void fetchOpenRooms();
    return () => {
      cancelled = true;
    };
  }, [categorySlug, allocationMode]);

  if (hasActiveBooking) {
    return (
      <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-8 space-y-4 max-w-xl">
        <StatusChip label="Application active" tone="moss" icon="check" />
        <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
          You already have a booking for this semester.
        </h1>
        <p className="text-sm text-[#4B5955]">
          View your room, bed hold timer, and payment timeline from your Resident Overview.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/student"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            Back to Overview
          </Link>
          <Link
            href="/student/pay"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#DFD6C5] bg-white px-5 text-sm font-semibold text-[#1B2321] hover:border-[#0E4A46]"
          >
            Payments &amp; Receipts
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categorySlug,
          floorPreference,
          bedId: allocationMode === "student_picks" && selectedBedId ? selectedBedId : undefined,
          notes,
          acceptHouseRules,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not submit application.");
        return;
      }
      localStorage.removeItem(DRAFT_KEY);
      router.push("/student");
      router.refresh();
    } catch {
      setError("Connection error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            2026/2027 · Semester 1
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            {allocationMode === "student_picks"
              ? "Choose Your Room & Bed"
              : "Reserve a Room Category"}
          </h1>
        </div>
        {savedAt && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F3EB] px-3 py-1 text-xs font-medium text-[#1E5936]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savedAt}</span>
          </span>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]">
          {error}
        </div>
      )}

      {/* Photo-Led Room Category Grid */}
      <fieldset className="space-y-3">
        <legend className="font-heading text-sm font-bold text-[#0E4A46]">
          1. Select Room Type
        </legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const selected = categorySlug === cat.slug;
            const photo = CATEGORY_PHOTOS[cat.slug] ?? CATEGORY_PHOTOS["2-in-1-standard"]!;
            return (
              <label
                key={cat.id}
                className={`cursor-pointer overflow-hidden rounded-[14px] border bg-white transition-all flex flex-col ${
                  selected
                    ? "border-[#0E4A46] ring-2 ring-[#0E4A46] shadow-[0_8px_24px_rgba(14,74,70,0.1)]"
                    : "border-[#DFD6C5] hover:border-[#0E4A46]/60"
                }`}
              >
                <div className="relative aspect-[16/10] bg-[#F2ECE0]">
                  <Image
                    src={photo}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <StatusChip
                      label={`${cat.freeBeds} open`}
                      tone={cat.freeBeds > 0 ? "moss" : "brick"}
                      icon="bed"
                    />
                  </div>
                </div>
                <div className="p-4 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="categorySlug"
                      value={cat.slug}
                      checked={selected}
                      onChange={() => setCategorySlug(cat.slug)}
                      className="mt-1 h-4 w-4 accent-[#0E4A46]"
                    />
                    <div>
                      <span className="block font-heading text-sm font-bold text-[#1B2321]">
                        {cat.name}
                      </span>
                      <span className="block text-xs text-[#4B5955]">
                        {cat.bedsPerRoom === 1 ? "Private room" : "2 beds · Shared"}
                      </span>
                    </div>
                  </div>
                  <span className="font-heading text-sm font-bold text-[#0E4A46] tabular-nums shrink-0">
                    {formatGhs(cat.pricePesewas)}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Step 2: Live Room & Bed Picker */}
      {allocationMode === "student_picks" ? (
        <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
                <BedDouble className="h-4 w-4" aria-hidden="true" />
                <span>2. Pick Your Exact Room &amp; Bed (48-hour hold)</span>
              </h2>
              <p className="text-xs text-[#4B5955] mt-0.5">
                Green beds are open right now. Click one to lock it on submission.
              </p>
            </div>
            {selectedBedId && (
              <button
                type="button"
                onClick={() => setSelectedBedId("")}
                className="text-xs font-semibold text-[#B34E28] hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>

          {loadingRooms ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-[10px] bg-[#F2ECE0]" />
              ))}
            </div>
          ) : openRooms.length === 0 ? (
            <p className="text-xs text-[#4B5955]">
              No open beds right now in this category. Submit to join the priority waitlist.
            </p>
          ) : (
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 max-h-80 overflow-y-auto pr-1">
              {openRooms.map((room) => (
                <div
                  key={room.id}
                  className="rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-heading font-bold text-[#1B2321] tabular-nums">
                      Room {room.roomNumber}
                    </span>
                    <span className="text-[10px] text-[#4B5955]">{room.floor}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {room.beds.map((bed) => {
                      const isFree = bed.state === "free";
                      const isPicked = selectedBedId === bed.id;
                      return (
                        <button
                          key={bed.id}
                          type="button"
                          disabled={!isFree}
                          onClick={() => setSelectedBedId(bed.id)}
                          className={`flex-1 min-h-[36px] rounded-[7px] border px-2 py-1 text-[11px] font-semibold transition-colors ${
                            isPicked
                              ? "border-[#B34E28] bg-[#B34E28] text-white"
                              : isFree
                                ? "border-[#2F7D4F] bg-white text-[#1E5936] hover:bg-[#E6F3EB]"
                                : "border-[#DFD6C5] bg-[#F2ECE0] text-[#4B5955]/50 cursor-not-allowed line-through"
                          }`}
                        >
                          {bed.bedNumber}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 rounded-[14px] border border-[#DFD6C5] bg-white p-5">
          <div>
            <label htmlFor="floorPref" className="block text-sm font-medium mb-1.5">
              2. Floor Preference (optional)
            </label>
            <select
              id="floorPref"
              value={floorPreference}
              onChange={(e) => setFloorPreference(e.target.value)}
              className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
            >
              <option value="any">No preference (fastest assignment)</option>
              <option value="Ground Floor">Ground Floor</option>
              <option value="1st Floor">1st Floor</option>
              <option value="2nd Floor">2nd Floor</option>
              <option value="3rd Floor">3rd Floor</option>
              <option value="4th Floor">4th Floor</option>
              <option value="5th Floor">5th Floor</option>
            </select>
          </div>
          <div>
            <label htmlFor="notes" className="block text-sm font-medium mb-1.5">
              Notes (optional)
            </label>
            <input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Ground floor needed for mobility"
              className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
            />
          </div>
        </div>
      )}

      {/* House Rules & Submit */}
      <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <label className="flex items-start gap-2.5 text-sm cursor-pointer max-w-xl">
          <input
            type="checkbox"
            checked={acceptHouseRules}
            onChange={(e) => setAcceptHouseRules(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#0E4A46]"
          />
          <span className="text-[#4B5955]">
            I accept the{" "}
            <Link href="/house-rules" className="font-semibold text-[#0E4A46] underline">
              House Rules
            </Link>{" "}
            and understand beds are held for 48 hours pending initial payment approval.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || !acceptHouseRules}
          className="min-h-[48px] shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-7 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting…</span>
            </>
          ) : (
            <span>
              {allocationMode === "student_picks" && selectedBedId
                ? "Hold Bed & Submit"
                : "Submit Application"}
            </span>
          )}
        </button>
      </div>
    </form>
  );
}
