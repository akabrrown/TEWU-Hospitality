"use client";

import { useEffect, useMemo, useState } from "react";
import { BedDouble, CheckCircle2, LayoutGrid, List, Loader2, Search, X } from "lucide-react";
import { formatGhs, hoursRemaining } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";
import type { RoleName } from "@/lib/auth/permissions";

interface BedView {
  id: string;
  bedNumber: string;
  state: "free" | "held" | "occupied" | "unavailable";
  holdExpiresAt?: string;
  allocationId?: string;
  allocationStatus?: string;
  occupant: {
    studentId: string;
    fullName: string;
    gender: "male" | "female";
    institutionName: string;
    studentNumber: string;
  } | null;
}

interface RoomView {
  id: string;
  roomNumber: string;
  floor: string;
  floorOrder: number;
  categorySlug: string;
  categoryName: string;
  shortLabel: string;
  capacity: number;
  roomGender: "male" | "female" | "open";
  pricePesewas?: number;
  condition: string;
  status: string;
  beds: BedView[];
}

interface ApprovedBooking {
  bookingId: string;
  bookingNo: string;
  categorySlug: string;
  studentName: string;
  studentGender: "male" | "female";
  institutionName: string;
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

export function InteractiveFloorMap({ role }: { role: RoleName }) {
  const [rooms, setRooms] = useState<RoomView[]>([]);
  const [approvedBookings, setApprovedBookings] = useState<ApprovedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [floorFilter, setFloorFilter] = useState("All Floors");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "open" | "male" | "female">("all");
  const [freeOnly, setFreeOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [selectedRoom, setSelectedRoom] = useState<RoomView | null>(null);
  const [activeBookingId, setActiveBookingId] = useState<string>("");
  const [actionMsg, setActionMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busyBedId, setBusyBedId] = useState<string | null>(null);

  const canAllocate = role === "manager";
  const canCheckIn = role === "manager" || role === "porter";

  async function loadMap() {
    setLoading(true);
    const res = await fetch("/api/v1/floor-map");
    if (res.ok) {
      const json = await res.json().catch(() => null);
      const nextRooms = Array.isArray(json?.data?.rooms) ? (json.data.rooms as RoomView[]) : [];
      const nextApproved = Array.isArray(json?.data?.approvedBookings)
        ? json.data.approvedBookings
        : [];
      setRooms(nextRooms);
      setApprovedBookings(nextApproved);
      if (selectedRoom) {
        const refreshed = nextRooms.find((r) => r.id === selectedRoom.id);
        setSelectedRoom(refreshed ?? null);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeBooking = approvedBookings.find((b) => b.bookingId === activeBookingId);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((r) => {
      if (floorFilter !== "All Floors" && r.floor !== floorFilter) return false;
      if (categoryFilter !== "all" && r.categorySlug !== categoryFilter) return false;
      if (genderFilter !== "all" && r.roomGender !== genderFilter) return false;
      if (freeOnly && !r.beds.some((b) => b.state === "free")) return false;
      if (q) {
        const matchRoom = r.roomNumber.toLowerCase().includes(q) || r.categoryName.toLowerCase().includes(q);
        const matchOccupant = r.beds.some((b) =>
          b.occupant?.fullName.toLowerCase().includes(q) ||
          b.occupant?.studentNumber.toLowerCase().includes(q)
        );
        if (!matchRoom && !matchOccupant) return false;
      }
      return true;
    });
  }, [rooms, floorFilter, categoryFilter, genderFilter, freeOnly, search]);

  function isGenderConflict(room: RoomView, booking?: ApprovedBooking): boolean {
    if (!booking || room.capacity <= 1) return false;
    return room.roomGender !== "open" && room.roomGender !== booking.studentGender;
  }

  const roomsByFloor = useMemo(() => {
    const grouped = new Map<string, RoomView[]>();
    for (const r of filteredRooms) {
      const list = grouped.get(r.floor) ?? [];
      list.push(r);
      grouped.set(r.floor, list);
    }
    return Array.from(grouped.entries());
  }, [filteredRooms]);

  async function allocateBed(bedId: string) {
    if (!activeBookingId) return;
    setBusyBedId(bedId);
    setActionMsg(null);
    const res = await fetch("/api/v1/allocations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: activeBookingId, bedId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionMsg({ type: "err", text: json.detail ?? "Bed could not be allocated." });
    } else {
      setActionMsg({ type: "ok", text: "Bed allocated with 48-hour hold." });
      setActiveBookingId("");
      await loadMap();
    }
    setBusyBedId(null);
  }

  async function handleCheckIn(allocationId: string) {
    setBusyBedId(allocationId);
    setActionMsg(null);
    const res = await fetch(`/api/v1/allocations/${allocationId}/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: "Keys issued and room condition verified at desk." }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionMsg({ type: "err", text: json.detail ?? "Check-in failed." });
    } else {
      setActionMsg({ type: "ok", text: "Student checked in successfully." });
      await loadMap();
    }
    setBusyBedId(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            Interactive Floor Map (79 Rooms · 150 Beds)
          </h1>
          <p className="text-sm text-[#4B5955]">
            Tap any room tile to inspect individual beds, occupants, and live availability.
            {role === "porter" && " Porter mode: occupant view only (financial fields hidden)."}
          </p>
        </div>

        <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              viewMode === "map"
                ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                : "border-[#DFD6C5] bg-white text-[#1B2321]"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Floor Map</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              viewMode === "list"
                ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                : "border-[#DFD6C5] bg-white text-[#1B2321]"
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>List View</span>
          </button>
        </div>
      </div>

      {/* Allocation Picker Bar (Managers Only) */}
      {canAllocate && approvedBookings.length > 0 && (
        <div className="rounded-[10px] border border-[#EBD2A4] bg-[#FBF1DF] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#7A4B07]">
              2-Click Bed Allocation Mode
            </p>
            <p className="text-xs text-[#7A4B07]/90">
              Select an approved applicant below; matching categories &amp; same-gender rooms stay highlighted while opposite-gender shared rooms lock automatically.
            </p>
          </div>
          <select
            aria-label="Select approved applicant to allocate"
            value={activeBookingId}
            onChange={(e) => setActiveBookingId(e.target.value)}
            className="w-full sm:w-auto min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-white px-3 text-sm"
          >
            <option value="">Select approved applicant ({approvedBookings.length})…</option>
            {approvedBookings.map((b) => (
              <option key={b.bookingId} value={b.bookingId}>
                {b.studentName} · {b.studentGender === "female" ? "Female" : "Male"} ({b.categorySlug.replaceAll("-", " ")})
              </option>
            ))}
          </select>
        </div>
      )}

      {actionMsg && (
        <div
          role="status"
          className={`rounded-[8px] border px-4 py-2.5 text-sm ${
            actionMsg.type === "ok"
              ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
              : "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323]"
          }`}
        >
          {actionMsg.text}
        </div>
      )}

      {/* Filter & Legend Bar */}
      <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 space-y-3">
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#4B5955]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search room or student…"
              className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] pl-9 pr-3 text-sm"
            />
          </div>
          <select
            aria-label="Filter by floor"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            className="min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm"
          >
            {FLOORS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm"
          >
            <option value="all">All 5 Categories</option>
            <option value="2-in-1-standard">2 in 1 Standard</option>
            <option value="1-in-1-standard">1 in 1 Standard</option>
            <option value="2-in-1-standard-kitchen">2 in 1 Standard + Kitchen</option>
            <option value="1-in-1-standard-kitchen">1 in 1 Standard + Kitchen</option>
            <option value="2-in-1-big-kitchen">2 in 1 Big Room + Kitchen</option>
          </select>
          <select
            aria-label="Filter by room gender lock"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value as "all" | "open" | "male" | "female")}
            className="min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm"
          >
            <option value="all">All Genders</option>
            <option value="open">Open / Empty Rooms</option>
            <option value="female">Female-Occupied Rooms</option>
            <option value="male">Male-Occupied Rooms</option>
          </select>
          <label className="flex items-center gap-2 text-sm cursor-pointer px-2">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="h-4 w-4 accent-[#0E4A46]"
            />
            <span>Free beds only</span>
          </label>
        </div>

        {/* Bed State Legend */}
        <div className="flex flex-wrap items-center gap-4 border-t border-[#F2ECE0] pt-3 text-xs text-[#4B5955]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] border-2 border-[#2F7D4F] bg-white" />
            Free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[#8F5B0C]" />
            Held (48h)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[#0E4A46]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-[3px] bg-[#A8B0AD]" />
            Unavailable / Maintenance
          </span>
        </div>
      </div>

      {/* Main Content + Side Detail Panel */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <div className={selectedRoom ? "lg:col-span-8 space-y-5" : "lg:col-span-12 space-y-5"}>
          {loading ? (
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
              {Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-[10px] bg-[#F2ECE0]" />
              ))}
            </div>
          ) : viewMode === "map" ? (
            roomsByFloor.map(([floorName, floorRooms]) => (
              <section key={floorName} className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#0E4A46]">
                    {floorName}
                  </h2>
                  <span className="text-xs text-[#4B5955] tabular-nums">
                    {floorRooms.length} rooms
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {floorRooms.map((room) => {
                    const isSelected = selectedRoom?.id === room.id;
                    const genderBlocked = isGenderConflict(room, activeBooking);
                    const dimmed =
                      Boolean(activeBooking) &&
                      (room.categorySlug !== activeBooking?.categorySlug || genderBlocked);
                    const sameGenderMatch =
                      Boolean(activeBooking) &&
                      room.categorySlug === activeBooking?.categorySlug &&
                      room.capacity > 1 &&
                      room.roomGender === activeBooking?.studentGender &&
                      room.beds.some((b) => b.state === "free");
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelectedRoom(room)}
                        aria-label={`Room ${room.roomNumber}, ${room.categoryName}, ${room.roomGender === "open" ? "Open room" : `${room.roomGender} room`}, ${room.beds.filter((b) => b.state === "free").length} of ${room.beds.length} beds free`}
                        className={`flex flex-col justify-between rounded-[8px] border p-2.5 text-left transition-all min-h-[86px] ${
                          isSelected
                            ? "border-[#B34E28] ring-2 ring-[#B34E28] bg-[#FAF6EF]"
                            : sameGenderMatch
                              ? "border-[#2F7D4F] bg-[#E6F3EB]/50 ring-1 ring-[#2F7D4F]/40"
                              : "border-[#DFD6C5] bg-[#FAF6EF]/60 hover:border-[#0E4A46]"
                        } ${dimmed ? "opacity-30" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-heading text-sm font-bold text-[#1B2321] tabular-nums">
                            {room.roomNumber}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              room.roomGender === "female"
                                ? "bg-[#F9E6EC] text-[#8E2A52]"
                                : room.roomGender === "male"
                                  ? "bg-[#E4EEF6] text-[#1A4B7C]"
                                  : "bg-[#F2ECE0] text-[#4B5955]"
                            }`}
                          >
                            {room.roomGender === "female"
                              ? "♀ F"
                              : room.roomGender === "male"
                                ? "♂ M"
                                : "Open"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] font-medium text-[#4B5955] truncate">
                          {room.shortLabel}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          {room.beds.map((bed) => (
                            <span
                              key={bed.id}
                              title={`${bed.bedNumber}: ${bed.state}${bed.occupant ? ` (${bed.occupant.fullName} · ${bed.occupant.gender})` : ""}`}
                              className={`h-4 w-4 rounded-[3px] ${
                                bed.state === "free"
                                  ? "border-2 border-[#2F7D4F] bg-white"
                                  : bed.state === "held"
                                    ? "bg-[#8F5B0C]"
                                    : bed.state === "occupied"
                                      ? "bg-[#0E4A46]"
                                      : "bg-[#A8B0AD]"
                              }`}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          ) : (
            <div className="overflow-x-auto rounded-[10px] border border-[#DFD6C5] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DFD6C5] bg-[#F2ECE0]/70 text-xs uppercase text-[#4B5955]">
                  <tr>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Floor</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Beds</th>
                    {role !== "porter" && <th className="px-4 py-3 text-right">Rate</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE0]">
                  {filteredRooms.map((room) => (
                    <tr
                      key={room.id}
                      onClick={() => setSelectedRoom(room)}
                      className="cursor-pointer hover:bg-[#FAF6EF]"
                    >
                      <td className="px-4 py-2.5 font-heading font-bold tabular-nums">{room.roomNumber}</td>
                      <td className="px-4 py-2.5 text-[#4B5955]">{room.floor}</td>
                      <td className="px-4 py-2.5">{room.categoryName}</td>
                      <td className="px-4 py-2.5 text-xs">
                        {room.beds.map((b) => `${b.bedNumber}: ${b.state}`).join(" · ")}
                      </td>
                      {role !== "porter" && (
                        <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                          {room.pricePesewas ? formatGhs(room.pricePesewas) : "—"}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Side Room Inspector Drawer */}
        {selectedRoom && (
          <aside className="lg:col-span-4 rounded-[10px] border border-[#DFD6C5] bg-white p-5 sticky top-20 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-[#F2ECE0] pb-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
                  Room {selectedRoom.roomNumber}
                </h2>
                <p className="text-xs text-[#4B5955]">
                  {selectedRoom.floor} · {selectedRoom.categoryName}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      selectedRoom.roomGender === "female"
                        ? "bg-[#F9E6EC] text-[#8E2A52]"
                        : selectedRoom.roomGender === "male"
                          ? "bg-[#E4EEF6] text-[#1A4B7C]"
                          : "bg-[#F2ECE0] text-[#4B5955]"
                    }`}
                  >
                    {selectedRoom.roomGender === "female"
                      ? "♀ Female Room"
                      : selectedRoom.roomGender === "male"
                        ? "♂ Male Room"
                        : "Open (Any Gender)"}
                  </span>
                  {selectedRoom.pricePesewas !== undefined && (
                    <span className="text-sm font-bold text-[#1B2321] tabular-nums">
                      {formatGhs(selectedRoom.pricePesewas)}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close room panel"
                onClick={() => setSelectedRoom(null)}
                className="rounded-[6px] p-1.5 text-[#4B5955] hover:bg-[#F2ECE0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {selectedRoom.beds.map((bed) => (
                <div
                  key={bed.id}
                  className="rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-[#1B2321] flex items-center gap-1.5">
                      <BedDouble className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
                      {bed.bedNumber}
                    </span>
                    <StatusChip
                      label={
                        bed.state === "held" && bed.holdExpiresAt
                          ? `Held · ${hoursRemaining(bed.holdExpiresAt)}h`
                          : bed.state
                      }
                      tone={
                        bed.state === "free"
                          ? "moss"
                          : bed.state === "held"
                            ? "amber"
                            : bed.state === "occupied"
                              ? "teal"
                              : "neutral"
                      }
                      icon={bed.state === "free" ? "check" : "bed"}
                    />
                  </div>

                  {bed.occupant ? (
                    <div className="text-xs text-[#4B5955] space-y-0.5">
                      <p className="font-semibold text-[#1B2321]">
                        {bed.occupant.fullName}{" "}
                        <span className="font-normal text-[#4B5955]">
                          ({bed.occupant.gender === "female" ? "Female" : "Male"})
                        </span>
                      </p>
                      <p>{bed.occupant.institutionName}</p>
                      <p className="tabular-nums">ID: {bed.occupant.studentNumber}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#4B5955]">
                      {bed.state === "unavailable"
                        ? "Out of service for maintenance."
                        : "Available for allocation."}
                    </p>
                  )}

                  {canAllocate && bed.state === "free" && activeBooking && (
                    isGenderConflict(selectedRoom, activeBooking) ? (
                      <div className="rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-3 py-2 text-xs font-medium text-[#8B2323]">
                        Blocked: Room {selectedRoom.roomNumber} is locked to{" "}
                        {selectedRoom.roomGender === "female" ? "Female" : "Male"} residents.
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyBedId === bed.id}
                        onClick={() => allocateBed(bed.id)}
                        className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-[#B34E28] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#963F1E]"
                      >
                        {busyBedId === bed.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>Assign to {activeBooking.studentName}</span>
                      </button>
                    )
                  )}

                  {canCheckIn && bed.allocationId && bed.allocationStatus === "confirmed" && (
                    <button
                      type="button"
                      disabled={busyBedId === bed.allocationId}
                      onClick={() => handleCheckIn(bed.allocationId!)}
                      className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-[#0E4A46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A3835]"
                    >
                      <span>Confirm Key Handover &amp; Check In</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
