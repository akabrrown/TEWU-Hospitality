"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { formatGhs } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";

interface CategoryOption {
  id: string;
  slug: string;
  name: string;
  bedsPerRoom: number;
  pricePesewas: number;
  freeBeds: number;
  description: string;
}

const DRAFT_KEY = "tewu_application_draft_v1";

export function ApplyWizard({
  categories,
  hasActiveBooking,
}: {
  categories: CategoryOption[];
  hasActiveBooking: boolean;
}) {
  const router = useRouter();
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug ?? "2-in-1-standard");
  const [floorPreference, setFloorPreference] = useState("any");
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
      setSavedAt("Draft saved locally");
    } catch {
      // Ignore storage errors
    }
  }, [categorySlug, floorPreference, notes]);

  if (hasActiveBooking) {
    return (
      <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
          Application Already Submitted
        </h2>
        <p className="text-sm text-[#4B5955]">
          You already have an active application for this semester. Track your review status and payment timeline from your Student Home.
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
            Apply for 2026/2027 · Semester 1
          </h1>
          <p className="text-sm text-[#4B5955]">
            Choose your preferred room category. Your rate is frozen onto your invoice on approval.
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
                <p className="mt-1 text-xs text-[#4B5955]">{cat.description}</p>
              </label>
            );
          })}
        </div>
      </fieldset>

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
            <option value="any">No preference (fastest allocation)</option>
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
            Accessibility or roommate note (optional)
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
              Tewu Hospitality House Rules
            </Link>{" "}
            and understand that approved beds are held for 48 hours pending initial payment approval.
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
              <span>Submitting application…</span>
            </>
          ) : (
            <span>Submit Application</span>
          )}
        </button>
      </div>
    </form>
  );
}
