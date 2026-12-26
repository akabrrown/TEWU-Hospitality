"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileText,
  Home,
  LayoutGrid,
  LogOut,
  Search,
  Settings,
  Shield,
  Shirt,
  User,
  Users,
  Wifi,
  WifiOff,
  Wrench,
} from "lucide-react";
import type { RoleName } from "@/lib/auth/permissions";

interface NavItem {
  href: string;
  label: string;
  icon:
    | "home"
    | "map"
    | "pay"
    | "laundry"
    | "wrench"
    | "shield"
    | "users"
    | "chart"
    | "settings"
    | "inspect"
    | "apply"
    | "room"
    | "docs"
    | "bell"
    | "user";
}

const ROLE_NAV: Record<RoleName, NavItem[]> = {
  student: [
    { href: "/student", label: "Overview", icon: "home" },
    { href: "/student/room", label: "My Room", icon: "room" },
    { href: "/student/apply", label: "Application", icon: "apply" },
    { href: "/student/documents", label: "Documents", icon: "docs" },
    { href: "/student/pay", label: "Pay & Receipts", icon: "pay" },
    { href: "/student/laundry", label: "Laundry", icon: "laundry" },
    { href: "/student/maintenance", label: "Maintenance", icon: "wrench" },
    { href: "/student/announcements", label: "Announcements", icon: "bell" },
    { href: "/student/profile", label: "Profile & Privacy", icon: "user" },
  ],
  porter: [
    { href: "/porter", label: "Rooms & Ops", icon: "map" },
    { href: "/manager/floor-map", label: "Floor Map", icon: "inspect" },
  ],
  manager: [
    { href: "/manager", label: "Overview", icon: "home" },
    { href: "/manager/floor-map", label: "Floor Map", icon: "map" },
    { href: "/manager/payments", label: "Payment Queue", icon: "pay" },
    { href: "/manager/reconciliation", label: "Reconciliation", icon: "chart" },
    { href: "/laundry", label: "Laundry", icon: "laundry" },
  ],
  owner: [
    { href: "/owner", label: "Financials", icon: "chart" },
    { href: "/manager/reconciliation", label: "Reconciliation", icon: "pay" },
    { href: "/manager/floor-map", label: "Occupancy Map", icon: "map" },
    { href: "/admin", label: "Audit Log", icon: "shield" },
  ],
  laundry_staff: [{ href: "/laundry", label: "Laundry Board", icon: "laundry" }],
  super_admin: [
    { href: "/admin", label: "System & Audit", icon: "settings" },
    { href: "/manager/floor-map", label: "Floor Map", icon: "map" },
    { href: "/owner", label: "Owner View", icon: "chart" },
  ],
};

function NavIcon({ name }: { name: NavItem["icon"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (name) {
    case "home":
      return <Home className={cls} />;
    case "map":
      return <LayoutGrid className={cls} />;
    case "pay":
      return <CreditCard className={cls} />;
    case "laundry":
      return <Shirt className={cls} />;
    case "wrench":
      return <Wrench className={cls} />;
    case "shield":
      return <Shield className={cls} />;
    case "users":
      return <Users className={cls} />;
    case "chart":
      return <BarChart3 className={cls} />;
    case "settings":
      return <Settings className={cls} />;
    case "inspect":
      return <ClipboardCheck className={cls} />;
    case "apply":
      return <FileCheck2 className={cls} />;
    case "room":
      return <BedDouble className={cls} />;
    case "docs":
      return <FileText className={cls} />;
    case "bell":
      return <Bell className={cls} />;
    case "user":
      return <User className={cls} />;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "T") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function AppShell({
  role,
  userName,
  pendingCount = 0,
  children,
}: {
  role: RoleName;
  userName: string;
  pendingCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const navItems = useMemo(() => ROLE_NAV[role] ?? [], [role]);

  useEffect(() => {
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const quickCommands = useMemo(() => {
    const base = [
      ...navItems.map((n) => ({ label: n.label, href: n.href, hint: "Navigate" })),
      { label: "Verify a Receipt (QR Code)", href: "/receipts/verify/TEWU-VRF-8841A", hint: "Public" },
      { label: "Accommodation Terms", href: "/terms", hint: "Policy" },
    ];
    if (!query.trim()) return base;
    const q = query.toLowerCase();
    return base.filter((c) => c.label.toLowerCase().includes(q));
  }, [navItems, query]);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-[#FAF6EF] text-[#1B2321] flex flex-col">
      {!online && (
        <div
          role="status"
          className="bg-[#8F5B0C] px-4 py-2 text-center text-xs font-medium text-white flex items-center justify-center gap-2"
        >
          <WifiOff className="h-4 w-4" aria-hidden="true" />
          <span>You are offline. Queued items will sync automatically when reconnected.</span>
        </div>
      )}

      {/* Refined Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DFD6C5]/90 bg-[#FAF6EF]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0E4A46] text-white shadow-sm group-hover:bg-[#0A3835] transition-colors">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block font-heading text-sm font-bold tracking-[0.06em] uppercase text-[#0E4A46]">
                Tewu Hospitality
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4B5955]">
                {role === "student" ? "Resident Portal" : `${role.replace("_", " ")} Portal`}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {role !== "student" && (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#DFD6C5] bg-white px-3.5 py-1.5 text-xs text-[#4B5955] hover:border-[#0E4A46] hover:text-[#1B2321] transition-colors"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Jump to…</span>
                <kbd className="rounded bg-[#FAF6EF] px-1.5 py-0.5 text-[10px] font-medium border border-[#DFD6C5]">
                  Ctrl K
                </kbd>
              </button>
            )}

            {role === "manager" && pendingCount > 0 && (
              <Link
                href="/manager/payments"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B34E28] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <span>{pendingCount} awaiting decision</span>
              </Link>
            )}

            {role === "porter" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-3 py-1 text-xs text-[#1B2321]">
                {online ? (
                  <Wifi className="h-3.5 w-3.5 text-[#2F7D4F]" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-[#8F5B0C]" aria-hidden="true" />
                )}
                <span>{online ? "Synced" : "Offline"}</span>
              </span>
            )}

            <div className="hidden md:flex items-center gap-2.5 rounded-full border border-[#DFD6C5] bg-white pl-1.5 pr-3.5 py-1">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0E4A46] text-[11px] font-bold text-white">
                {getInitials(userName)}
              </span>
              <span className="text-xs font-semibold text-[#1B2321] truncate max-w-[140px]">
                {userName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B2321] hover:border-[#A32D2D] hover:text-[#A32D2D] transition-colors disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1360px] flex-1 gap-7 px-4 py-7 sm:px-6 pb-24 md:pb-10">
        {/* Refined Sidebar */}
        <aside className="hidden md:block w-60 shrink-0">
          <div className="sticky top-24 space-y-5">
            <nav aria-label="Portal navigation" className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? "bg-[#0E4A46] text-white shadow-[0_4px_14px_rgba(14,74,70,0.18)]"
                        : "text-[#3B4743] hover:bg-white hover:text-[#0E4A46]"
                    }`}
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {role === "student" && (
              <div className="rounded-[12px] border border-[#DFD6C5] bg-white p-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B34E28]">
                  24/7 Front Desk
                </p>
                <p className="text-xs font-semibold text-[#1B2321]">
                  Kinshasha Avenue, Accra
                </p>
                <a
                  href="tel:+233244100001"
                  className="block text-xs font-medium text-[#0E4A46] hover:underline"
                >
                  +233 24 410 0001
                </a>
                <p className="text-[11px] text-[#4B5955]">
                  Visiting hours: 08:00 – 20:00
                </p>
              </div>
            )}
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex md:hidden border-t border-[#DFD6C5] bg-[#FAF6EF]/98 backdrop-blur-md px-2 py-1.5"
      >
        {navItems.slice(0, 4).map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 rounded-[10px] px-1 text-[11px] font-semibold transition-colors ${
                active ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              <NavIcon name={item.icon} />
              <span className="truncate max-w-[78px]">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      {/* Command Palette (Ctrl/Cmd + K) */}
      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[12px] border border-[#DFD6C5] bg-[#FAF6EF] p-3 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-[#DFD6C5] pb-2">
              <Search className="h-4 w-4 text-[#4B5955]" aria-hidden="true" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to floor map, payment queue, or screen…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#4B5955]"
              />
            </div>
            <ul className="mt-2 max-h-64 overflow-y-auto divide-y divide-[#DFD6C5]/60">
              {quickCommands.map((cmd) => (
                <li key={cmd.href}>
                  <Link
                    href={cmd.href}
                    onClick={() => setPaletteOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2.5 text-sm hover:bg-[#F2ECE0] rounded-[6px]"
                  >
                    <span className="font-medium text-[#1B2321]">{cmd.label}</span>
                    <span className="text-xs text-[#4B5955]">{cmd.hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <footer className="hidden md:block border-t border-[#DFD6C5] bg-[#F2ECE0]/50 py-3.5 px-6 text-xs text-[#4B5955]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between">
          <span>Tewu Hospitality · Kinshasha Avenue, Accra</span>
          <span>Powered by Codey Dev</span>
        </div>
      </footer>
    </div>
  );
}
