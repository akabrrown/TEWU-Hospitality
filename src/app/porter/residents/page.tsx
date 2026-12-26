"use client";

import { useEffect, useMemo, useState } from "react";
import { Phone, Search, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";

interface DirectoryResident {
  id: string;
  fullName: string;
  institutionName: string;
  programme: string;
  level: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  allocationStatus: string;
  roomNumber: string;
  bedNumber: string;
  floor: string;
  categoryName: string;
}

const FLOORS = [
  "All Floors",
  "Ground Floor",
  "1st Floor",
  "2nd Floor",
  "3rd Floor",
  "4th Floor",
  "5th Floor",
];

export default function PorterResidentsDirectoryPage() {
  const [residents, setResidents] = useState<DirectoryResident[]>([]);
  const [search, setSearch] = useState("");
  const [floor, setFloor] = useState("All Floors");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/operations", { credentials: "same-origin" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.detail ?? "Could not load resident directory.");
      }
      const json = await res.json();
      setResidents(json.data.residents ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load resident directory.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return residents.filter((r) => {
      if (floor !== "All Floors" && r.floor !== floor) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.roomNumber.toLowerCase().includes(q) ||
        r.institutionName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q)
      );
    });
  }, [residents, search, floor]);

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Resident Directory · Operational View
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Residents &amp; Emergency Contacts
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Room assignments and emergency contacts for floor safety. Financial data is restricted.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0E4A46] self-start">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{filtered.length} residents</span>
          </span>
        </div>

        {/* Search + Floor Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5955]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, room number, school, or phone…"
              className="w-full min-h-[44px] rounded-full border border-[#DFD6C5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0E4A46]"
            />
          </div>

          <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#F2ECE0]/80 p-1 whitespace-nowrap">
              {FLOORS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFloor(f)}
                  className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    floor === f ? "bg-[#0E4A46] text-white" : "text-[#4B5955] hover:text-[#1B2321]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-full bg-[#8B2323] px-3 py-1 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-44 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
            <div className="h-44 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
            <div className="h-44 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
            No residents match your current filter.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((r) => (
              <article
                key={r.id}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-heading text-base font-bold text-[#1B2321] truncate">
                        {r.fullName}
                      </h2>
                      <p className="text-xs text-[#4B5955] truncate">
                        {r.institutionName} · {r.level}
                      </p>
                    </div>
                    <StatusChip
                      label={r.allocationStatus}
                      tone={
                        r.allocationStatus === "active"
                          ? "moss"
                          : r.allocationStatus === "confirmed"
                          ? "amber"
                          : "neutral"
                      }
                      icon={r.allocationStatus === "active" ? "check" : "clock"}
                    />
                  </div>

                  <div className="rounded-[12px] bg-[#FAF6EF] p-3 text-xs flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase text-[#4B5955]">Room &amp; Bed</p>
                      <p className="font-heading font-bold text-[#0E4A46]">
                        {r.roomNumber === "—" ? "Unassigned" : `Room ${r.roomNumber} · ${r.bedNumber}`}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#4B5955]">{r.floor}</span>
                  </div>
                </div>

                <div className="border-t border-[#F2ECE0] pt-3 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#4B5955]">Resident phone</span>
                    <a
                      href={`tel:${r.phone}`}
                      className="inline-flex min-h-[32px] items-center gap-1 font-semibold text-[#0E4A46] hover:underline tabular-nums"
                    >
                      <Phone className="h-3 w-3" aria-hidden="true" />
                      {r.phone}
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#4B5955] min-w-0 truncate">
                      Emergency ({r.emergencyContactName})
                    </span>
                    <a
                      href={`tel:${r.emergencyContactPhone}`}
                      className="inline-flex min-h-[32px] items-center shrink-0 font-semibold text-[#B34E28] hover:underline tabular-nums"
                    >
                      {r.emergencyContactPhone}
                    </a>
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
