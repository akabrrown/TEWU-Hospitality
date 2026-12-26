"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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

  // Load live open rooms & beds when role has enabled direct student picking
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
      <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
          Application Already Submitted
        </h2>
        <p className="text-sm text-[#4B5955]">
          You already have an active application for this semester. Track status and payments from Student Home.
        </p>
        <Link
          href="/student"
          className="inline-flex min-h-[42px] items-center rounded-[8px] bg-[#0E4A46] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Student Home
        </Link>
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
      setError("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            {allocationMode === "student_picks"
              ? "Book Your Room & Bed"
              : "Reserve a Room Category"}
          </h1>
          <p className="text-sm text-[#4B5955]">
            {allocationMode === "student_picks"
              ? "Pick an open room & bed below to lock a 48-hour hold, or leave blank for automatic assignment."
              : "Choose your category and floor preference. Management assigns your exact bed on approval."}
          </p>
        </div>
        {savedAt && (
          <span className="text-xs text-[#2F7D4F] flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savedAt}</span>
          </span>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]">
          {error}
        </div>
      )}

      {/* Step 1: Room Category */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-[#1B2321]">
          1. Select Room Category
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((cat) => {
            const selected = categorySlug === cat.slug;
            return (
              <label
                key={cat.id}
                className={`cursor-pointer rounded-[10px] border p-4 transition-colors ${
                  selected
                    ? "border-[#0E4A46] bg-[#E4F0EF]/40 ring-1 ring-[#0E4A46]"
                    : "border-[#DFD6C5] bg-white hover:border-[#0E4A46]/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="categorySlug"
                      value={cat.slug}
                      checked={selected}
                      onChange={() => setCategorySlug(cat.slug)}
                      className="h-4 w-4 accent-[#0E4A46]"
                    />
                    <span className="font-heading text-sm font-bold text-[#1B2321]">
                      {cat.name}
                    </span>
                  </div>
                  <StatusChip
                    label={`${cat.freeBeds} free`}
                    tone={cat.freeBeds > 0 ? "moss" : "brick"}
                    icon="bed"
                  />
                </div>
                <p className="mt-2 font-heading text-lg font-bold text-[#0E4A46] tabular-nums">
                  {formatGhs(cat.pricePesewas)}
                </p>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Step 2: Conditional Live Room & Bed Picker (when student_picks mode is active) */}
      {allocationMode === "student_picks" ? (
        <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#1B2321] flex items-center gap-2">
              <BedDouble className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
              <span>2. Pick Your Exact Room &amp; Bed (48-hour hold)</span>
            </h2>
            {selectedBedId && (
              <button
                type="button"
                onClick={() => setSelectedBedId("")}
                className="text-xs font-medium text-[#B34E28] hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>

          {loadingRooms ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-[8px] bg-[#F2ECE0]" />
              ))}
            </div>
          ) : openRooms.length === 0 ? (
            <p className="text-xs text-[#4B5955]">
              No open beds right now in this category. Submit to join the priority waitlist.
            </p>
          ) : (
            <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 max-h-72 overflow-y-auto pr-1">
              {openRooms.map((room) => (
                <div
                  key={room.id}
                  className="rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-heading font-bold text-[#1B2321] tabular-nums">
                      Rm {room.roomNumber}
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
                          className={`flex-1 min-h-[34px] rounded-[6px] border px-2 py-1 text-[11px] font-semibold transition-colors ${
                            isPicked
                              ? "border-[#B34E28] bg-[#B34E28] text-white"
                              : isFree
                                ? "border-[#2F7D4F] bg-white text-[#1E5936] hover:bg-[#E6F3EB]"
                                : "border-[#DFD6C5] bg-[#F2ECE0] text-[#4B5955]/60 cursor-not-allowed line-through"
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
        <div className="grid gap-4 sm:grid-cols-2 rounded-[10px] border border-[#DFD6C5] bg-white p-5">
          <div>
            <label htmlFor="floorPref" className="block text-sm font-medium mb-1">
              2. Floor Preference (optional)
            </label>
            <select
              id="floorPref"
              value={floorPreference}
              onChange={(e) => setFloorPreference(e.target.value)}
              className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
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
            <label htmlFor="notes" className="block text-sm font-medium mb-1">
              Notes (optional)
            </label>
            <input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Ground floor needed for mobility"
              className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
            />
          </div>
        </div>
      )}

      {/* House Rules & Submit */}
      <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
        <label className="flex items-start gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={acceptHouseRules}
            onChange={(e) => setAcceptHouseRules(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#0E4A46]"
          />
          <span>
            I accept the{" "}
            <Link href="/house-rules" className="font-medium text-[#0E4A46] underline">
              House Rules
            </Link>{" "}
            and understand beds are held for 48 hours pending initial payment approval.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || !acceptHouseRules}
          className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting…</span>
            </>
          ) : (
            <span>
              {allocationMode === "student_picks" && selectedBedId
                ? "Hold Selected Bed & Submit"
                : "Submit Application"}
            </span>
          )}
        </button>
      </div>
    </form>
  );
}
