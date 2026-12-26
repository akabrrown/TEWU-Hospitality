"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Loader2, Save } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { formatGhs } from "@/lib/format";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";

interface CategoryRate {
  id: string;
  slug: RoomCategorySlug;
  name: string;
  bedsPerRoom: number;
  hasKitchen: boolean;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  pricePesewas: number;
}

export default function OwnerRatesPage() {
  const [categories, setCategories] = useState<CategoryRate[]>([]);
  const [draftGhs, setDraftGhs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/v1/owner/rates", { credentials: "same-origin" });
      if (res.ok) {
        const json = await res.json();
        const list = (json.data.categories ?? []) as CategoryRate[];
        setCategories(list);
        const initial: Record<string, string> = {};
        for (const c of list) {
          initial[c.slug] = String(Math.round(c.pricePesewas / 100));
        }
        setDraftGhs(initial);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveRate(slug: RoomCategorySlug, name: string) {
    setError(null);
    setFeedback(null);
    const val = Number(draftGhs[slug]);
    if (!Number.isFinite(val) || val < 1000 || val > 100000) {
      setError(`Enter a valid rate for ${name} between GH₵ 1,000 and GH₵ 100,000.`);
      return;
    }

    setBusySlug(slug);
    try {
      const res = await fetch("/api/v1/owner/rates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categorySlug: slug, priceGhs: val }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not update category rate.");
        return;
      }
      setFeedback(`Updated ${name} to ${formatGhs(val * 100)} for upcoming bookings (existing price snapshots preserved).`);
      await load();
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <AppShell role="owner" userName="Dr. Mensah-Bonsu">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Fee Schedule Governance · BR-02 Protected
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            Room Rates &amp; Pricing Controls
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Update semester pricing across all 5 room categories. Existing student invoices remain locked to their original booking snapshot.
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[12px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-3 text-xs font-medium text-[#1E5936]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-40 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
            <div className="h-40 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {categories.map((cat) => (
              <article
                key={cat.id}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-heading text-base font-bold text-[#1B2321] flex items-center gap-1.5">
                      <CreditCard className="h-4 w-4 text-[#0E4A46] shrink-0" aria-hidden="true" />
                      <span className="leading-snug">{cat.name}</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[#4B5955]">
                      {cat.totalRooms} rooms · {cat.totalBeds} beds · {cat.hasKitchen ? "Private kitchen" : "Standard ensuite"}
                    </p>
                  </div>
                  <span className="shrink-0 font-heading text-sm font-extrabold text-[#0E4A46] tabular-nums">
                    {formatGhs(cat.pricePesewas)}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 border-t border-[#F2ECE0] pt-3">
                  <div className="flex-1">
                    <label
                      htmlFor={`rate-${cat.slug}`}
                      className="block text-[11px] font-semibold text-[#4B5955] mb-1"
                    >
                      New Semester Rate (GH₵)
                    </label>
                    <input
                      id={`rate-${cat.slug}`}
                      type="number"
                      min={1000}
                      max={100000}
                      step={100}
                      value={draftGhs[cat.slug] ?? ""}
                      onChange={(e) =>
                        setDraftGhs((p) => ({ ...p, [cat.slug]: e.target.value }))
                      }
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div className="sm:self-end">
                    <button
                      type="button"
                      disabled={busySlug === cat.slug}
                      onClick={() => void saveRate(cat.slug, cat.name)}
                      className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                    >
                      {busySlug === cat.slug ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Save Rate</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
