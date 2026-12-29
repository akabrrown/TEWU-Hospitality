"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileText,
  Home,
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Search,
  Settings,
  Shield,
  Shirt,
  User,
  Users,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from "lucide-react";
import type { RoleName } from "@/lib/auth/permissions";

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  group: string;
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
    { href: "/student", label: "Overview", mobileLabel: "Home", group: "Stay", icon: "home" },
    { href: "/student/room", label: "My Room", mobileLabel: "Room", group: "Stay", icon: "room" },
    { href: "/student/apply", label: "Request Quote", mobileLabel: "Quote", group: "Stay", icon: "apply" },
    { href: "/student/pay", label: "Pay & Receipts", mobileLabel: "Pay", group: "Services", icon: "pay" },
    { href: "/student/laundry", label: "Laundry", mobileLabel: "Laundry", group: "Services", icon: "laundry" },
    { href: "/student/documents", label: "Documents", mobileLabel: "Docs", group: "Stay", icon: "docs" },
    { href: "/student/maintenance", label: "Maintenance", mobileLabel: "Repairs", group: "Services", icon: "wrench" },
    { href: "/student/announcements", label: "Announcements", mobileLabel: "Notices", group: "Account", icon: "bell" },
    { href: "/student/profile", label: "Profile & Privacy", mobileLabel: "Profile", group: "Account", icon: "user" },
  ],
  porter: [
    { href: "/porter", label: "Desk Overview", mobileLabel: "Desk", group: "Front Desk", icon: "home" },
    { href: "/porter/check-in", label: "Check-In & Out", mobileLabel: "Check-In", group: "Front Desk", icon: "inspect" },
    { href: "/porter/visitors", label: "Visitor Log", mobileLabel: "Visitors", group: "Front Desk", icon: "users" },
    { href: "/porter/inspections", label: "Inspections", mobileLabel: "Inspect", group: "Floor Ops", icon: "room" },
    { href: "/porter/incidents", label: "Incidents & Faults", mobileLabel: "Alerts", group: "Floor Ops", icon: "shield" },
    { href: "/porter/residents", label: "Residents", mobileLabel: "Residents", group: "Floor Ops", icon: "user" },
    { href: "/manager/floor-map", label: "Floor Map", mobileLabel: "Map", group: "Floor Ops", icon: "map" },
    { href: "/profile", label: "My Profile", mobileLabel: "Profile", group: "Account", icon: "user" },
  ],
  manager: [
    { href: "/manager", label: "Overview", mobileLabel: "Home", group: "Operations", icon: "home" },
    { href: "/manager/quotes", label: "Quotes & Allocation", mobileLabel: "Quotes", group: "Operations", icon: "apply" },
    { href: "/manager/floor-map", label: "Floor Map", mobileLabel: "Map", group: "Operations", icon: "map" },
    { href: "/manager/payments", label: "Payment Queue", mobileLabel: "Queue", group: "Finance", icon: "pay" },
    { href: "/manager/students", label: "Students & Docs", mobileLabel: "Students", group: "Residents", icon: "users" },
    { href: "/manager/maintenance", label: "Maintenance & Cases", mobileLabel: "Repairs", group: "Operations", icon: "wrench" },
    { href: "/manager/expenses", label: "Expenses & Refunds", mobileLabel: "Expenses", group: "Finance", icon: "docs" },
    { href: "/manager/reconciliation", label: "Reconciliation", mobileLabel: "Recon", group: "Finance", icon: "chart" },
    { href: "/manager/announcements", label: "Announcements", mobileLabel: "Notices", group: "Residents", icon: "bell" },
    { href: "/profile", label: "My Profile", mobileLabel: "Profile", group: "Account", icon: "user" },
  ],
  owner: [
    { href: "/owner", label: "Executive Overview", mobileLabel: "Overview", group: "Oversight", icon: "home" },
    { href: "/owner/approvals", label: "Approvals Queue", mobileLabel: "Approve", group: "Governance", icon: "inspect" },
    { href: "/owner/reports", label: "Financial Reports", mobileLabel: "Reports", group: "Oversight", icon: "chart" },
    { href: "/owner/rates", label: "Room Rates & Fees", mobileLabel: "Rates", group: "Governance", icon: "pay" },
    { href: "/manager/reconciliation", label: "Reconciliation", mobileLabel: "Recon", group: "Oversight", icon: "docs" },
    { href: "/manager/floor-map", label: "Occupancy Map", mobileLabel: "Map", group: "Oversight", icon: "map" },
    { href: "/owner/audit", label: "Audit Trail", mobileLabel: "Audit", group: "Governance", icon: "shield" },
    { href: "/profile", label: "My Profile", mobileLabel: "Profile", group: "Account", icon: "user" },
  ],
  laundry_staff: [
    { href: "/laundry", label: "Wash Board", mobileLabel: "Board", group: "Laundry Desk", icon: "laundry" },
    { href: "/laundry/drop-off", label: "Walk-In Drop-Off", mobileLabel: "Drop-Off", group: "Laundry Desk", icon: "inspect" },
    { href: "/laundry/billing", label: "Add-On Billing", mobileLabel: "Billing", group: "Laundry Desk", icon: "pay" },
    { href: "/laundry/history", label: "History & Log", mobileLabel: "History", group: "Laundry Desk", icon: "docs" },
    { href: "/profile", label: "My Profile", mobileLabel: "Profile", group: "Account", icon: "user" },
  ],
  super_admin: [
    { href: "/admin", label: "System Overview", mobileLabel: "Admin", group: "Admin", icon: "home" },
    { href: "/manager/quotes", label: "Quotes & Allocation", mobileLabel: "Quotes", group: "Oversight", icon: "apply" },
    { href: "/admin/users", label: "Users & RBAC", mobileLabel: "Users", group: "Admin", icon: "users" },
    { href: "/admin/settings", label: "System Settings", mobileLabel: "Settings", group: "Admin", icon: "settings" },
    { href: "/admin/privacy", label: "Act 843 Privacy", mobileLabel: "Privacy", group: "Compliance", icon: "shield" },
    { href: "/admin/audit", label: "Audit & Telemetry", mobileLabel: "Audit", group: "Compliance", icon: "docs" },
    { href: "/manager/floor-map", label: "Floor Map", mobileLabel: "Map", group: "Oversight", icon: "map" },
    { href: "/owner", label: "Owner View", mobileLabel: "Owner", group: "Oversight", icon: "chart" },
    { href: "/profile", label: "My Profile", mobileLabel: "Profile", group: "Account", icon: "user" },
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
  showWipModules = true,
  children,
}: {
  role: RoleName;
  userName: string;
  pendingCount?: number;
  showWipModules?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const navItems = useMemo(() => {
    const base = ROLE_NAV[role] ?? [];
    if (role === "student" && !showWipModules) {
      return base.filter((item) => item.href !== "/student/laundry" && item.href !== "/student/pay");
    }
    return base;
  }, [role, showWipModules]);

  const groupedNav = useMemo(() => {
    const map = new Map<string, NavItem[]>();
    for (const item of navItems) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [navItems]);

  const activeNav = navItems.find((n) => n.href === pathname);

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
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Hide mobile header & bottom tab nav while actively scrolling; glide back in when scrolling stops
  useEffect(() => {
    let lastY = window.scrollY;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const onScroll = () => {
      const y = window.scrollY;
      if (idleTimer) clearTimeout(idleTimer);

      if (y <= 24) {
        setChromeHidden(false);
      } else {
        // Hide only while actively scrolling down; always reveal after scroll stops.
        if (y > lastY + 4) {
          setChromeHidden(true);
        } else if (y < lastY - 4) {
          setChromeHidden(false);
        }
        idleTimer = setTimeout(() => {
          setChromeHidden(false);
        }, 220);
      }
      lastY = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (idleTimer) clearTimeout(idleTimer);
    };
  }, []);

  // Auto-hide the mobile More menu whenever the user scrolls
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const startY = window.scrollY;
    let touchStartY: number | null = null;

    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 10) setMobileMenuOpen(false);
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 8) setMobileMenuOpen(false);
    };
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY === null) return;
      const curY = e.touches[0]?.clientY ?? touchStartY;
      if (Math.abs(curY - touchStartY) > 14) setMobileMenuOpen(false);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [mobileMenuOpen]);

  const quickCommands = useMemo(() => {
    const base = [
      ...navItems.map((n) => ({ label: n.label, href: n.href, hint: n.group })),
      { label: "Verify a Receipt", href: "/receipts/verify/TEWU-VRF-8841A", hint: "Public" },
      { label: "Public Homepage", href: "/", hint: "Site" },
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

      {/* Floating Liquid-Glass Mobile Header */}
      <header
        className={`sticky top-0 z-30 md:hidden px-3.5 pt-[max(0.65rem,env(safe-area-inset-top))] pb-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          chromeHidden && !mobileMenuOpen
            ? "-translate-y-[140%] opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div className="mx-auto flex w-full max-w-[420px] items-center justify-between gap-2 rounded-full border border-white/80 bg-[#FAF6EF]/68 p-1.5 pl-2 shadow-[0_10px_28px_rgba(14,74,70,0.10),inset_0_1px_1px_rgba(255,255,255,0.92)] ring-1 ring-[#0E4A46]/8 backdrop-blur-2xl backdrop-saturate-150">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-full pr-2 transition-opacity active:opacity-80"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E4A46] text-[#EBD2A4] shadow-[0_4px_12px_rgba(14,74,70,0.22)]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#4B5955] truncate">
                TEWU · {activeNav?.group ?? "Portal"}
              </span>
              <span className="block font-heading text-[13px] font-bold text-[#1B2321] truncate">
                {activeNav?.label ?? "Portal"}
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            {role === "student" ? (
              <>
                <Link
                  href="/student/announcements"
                  aria-label="Announcements and notices"
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-all active:scale-95 ${
                    pathname === "/student/announcements"
                      ? "border-[#0E4A46] bg-[#0E4A46] text-[#FAF6EF]"
                      : "border-white/80 bg-white/75 text-[#0E4A46] hover:bg-white"
                  }`}
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {pathname !== "/student/announcements" && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#B34E28]"
                    />
                  )}
                </Link>
                <Link
                  href="/student/profile"
                  aria-label="Open profile"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0E4A46] text-[11px] font-bold text-[#FAF6EF] ring-2 ring-[#C8A252]/45 shadow-[0_4px_12px_rgba(14,74,70,0.22)] transition-transform active:scale-95"
                >
                  {getInitials(userName)}
                </Link>
              </>
            ) : (
              <>
                {role === "manager" && pendingCount > 0 && (
                  <Link
                    href="/manager/payments"
                    className="inline-flex h-8 items-center rounded-full bg-[#B34E28] px-2.5 text-[11px] font-semibold text-white"
                  >
                    {pendingCount}
                  </Link>
                )}
                {role === "porter" && (
                  <span className="inline-flex h-8 items-center gap-1 rounded-full border border-white/80 bg-white/75 px-2.5 text-[11px] font-medium text-[#1B2321]">
                    {online ? (
                      <Wifi className="h-3 w-3 text-[#2F7D4F]" aria-hidden="true" />
                    ) : (
                      <WifiOff className="h-3 w-3 text-[#8F5B0C]" aria-hidden="true" />
                    )}
                    <span>{online ? "Synced" : "Offline"}</span>
                  </span>
                )}
                <Link
                  href="/profile"
                  aria-label="Open staff profile"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0E4A46] text-[11px] font-bold text-[#FAF6EF] ring-2 ring-[#C8A252]/45 shadow-[0_4px_12px_rgba(14,74,70,0.22)] transition-transform active:scale-95"
                >
                  {getInitials(userName)}
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  aria-label="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/75 text-[#1B2321] transition-all active:scale-95 hover:bg-white disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Architectural Workspace */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-5 sm:px-6 pb-28 md:pb-8">
        {/* Desktop Floating Deep-Teal Architectural Dock */}
        <aside
          className={`hidden md:flex flex-col shrink-0 transition-all duration-300 ${
            collapsed ? "w-[80px]" : "w-[252px]"
          }`}
        >
          <div className="sticky top-5 flex h-[calc(100dvh-2.5rem)] flex-col justify-between rounded-[22px] bg-[#0E4A46] p-3.5 text-white shadow-[0_18px_48px_rgba(14,74,70,0.2)] border border-[#195E59]">
            {/* Top Brand + Collapse Toggle */}
            <div className="space-y-4 overflow-y-auto pr-0.5">
              <div
                className={`flex items-center border-b border-[#C8A252]/25 pb-3.5 ${
                  collapsed ? "justify-center" : "justify-between px-1"
                }`}
              >
                {!collapsed && (
                  <Link href="/" className="leading-none">
                    <span className="block font-heading text-base font-bold tracking-[0.22em] uppercase text-white">
                      TEWU
                    </span>
                    <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
                      {role === "student" ? "Resident Portal" : role.replace("_", " ")}
                    </span>
                  </Link>
                )}
                <button
                  type="button"
                  aria-label={collapsed ? "Expand navigation dock" : "Collapse navigation dock"}
                  onClick={() => setCollapsed((v) => !v)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/85 hover:bg-white/20 hover:text-white transition-colors"
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-4 w-4" />
                  ) : (
                    <PanelLeftClose className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Grouped Nav Pills */}
              <nav aria-label="Portal navigation" className="space-y-4">
                {groupedNav.map(([groupName, items]) => (
                  <div key={groupName} className="space-y-1">
                    {!collapsed && (
                      <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#EBD2A4]/70">
                        {groupName}
                      </p>
                    )}
                    {items.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          title={collapsed ? item.label : undefined}
                          className={`group flex items-center gap-3 rounded-[12px] py-2.5 text-sm font-medium transition-all ${
                            collapsed ? "justify-center px-2" : "px-3"
                          } ${
                            active
                              ? "bg-[#FAF6EF] text-[#0E4A46] font-semibold shadow-sm"
                              : "text-white/80 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <NavIcon name={item.icon} />
                          {!collapsed && (
                            <span className="flex-1 truncate">{item.label}</span>
                          )}
                          {!collapsed && active && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#B34E28]"
                            />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>

            {/* Bottom Profile & Front Desk */}
            <div className="space-y-2.5 border-t border-white/15 pt-3">
              {!collapsed && role === "student" && (
                <a
                  href="tel:+233275599559"
                  className="flex items-center gap-2 rounded-[10px] bg-white/8 px-3 py-2 text-[11px] text-white/85 hover:bg-white/15 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#EBD2A4] shrink-0" aria-hidden="true" />
                  <span className="truncate">Client Service · 027 559 9559</span>
                </a>
              )}

              <div
                className={`flex items-center gap-2.5 rounded-[12px] bg-black/20 p-2 ${
                  collapsed ? "justify-center" : "justify-between"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C8A252] text-[11px] font-bold text-[#0E4A46]">
                    {getInitials(userName)}
                  </span>
                  {!collapsed && (
                    <div className="min-w-0 leading-tight">
                      <p className="text-xs font-semibold text-white truncate">{userName}</p>
                      <p className="text-[10px] text-white/65 capitalize truncate">
                        {role.replace("_", " ")}
                      </p>
                    </div>
                  )}
                </div>

                {!collapsed && (
                  <button
                    type="button"
                    aria-label="Sign out"
                    title="Sign out"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/75 hover:bg-[#A32D2D] hover:text-white transition-colors disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Content Column */}
        <div className="min-w-0 flex-1 flex flex-col gap-5">
          {/* Minimal Utility Ribbon (Desktop) */}
          <div className="hidden md:flex items-center justify-between gap-3 rounded-[14px] border border-[#DFD6C5] bg-white/85 px-4 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-xs text-[#4B5955]">
              <span className="font-semibold text-[#0E4A46]">
                {activeNav?.group ?? "Portal"}
              </span>
              <span>/</span>
              <span className="font-medium text-[#1B2321]">
                {activeNav?.label ?? "Workspace"}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {role !== "student" && (
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3 py-1 text-xs text-[#4B5955] hover:border-[#0E4A46] hover:text-[#1B2321]"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Quick jump</span>
                  <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] border border-[#DFD6C5]">
                    Ctrl K
                  </kbd>
                </button>
              )}

              {role === "manager" && pendingCount > 0 && (
                <Link
                  href="/manager/payments"
                  className="rounded-full bg-[#B34E28] px-3 py-1 text-xs font-semibold text-white hover:bg-[#963F1E]"
                >
                  {pendingCount} awaiting decision
                </Link>
              )}

              {role === "porter" && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3 py-1 text-xs">
                  {online ? (
                    <Wifi className="h-3.5 w-3.5 text-[#2F7D4F]" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3.5 w-3.5 text-[#8F5B0C]" aria-hidden="true" />
                  )}
                  <span>{online ? "Synced" : "Offline"}</span>
                </span>
              )}

              <span className="text-[11px] font-medium text-[#4B5955]">
                Kinshasha Avenue · Accra
              </span>
            </div>
          </div>

          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">{children}</main>

          <footer className="hidden md:flex items-center justify-between border-t border-[#DFD6C5] pt-4 text-xs text-[#4B5955]">
            <span>Tewu Hospitality · 2026/2027 Academic Year</span>
            <span>Powered by Codey Dev</span>
          </footer>
        </div>
      </div>

      {/* Mobile Split Liquid-Glass Architectural Dock */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[max(0.85rem,env(safe-area-inset-bottom))] z-50 flex md:hidden justify-center px-3.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          chromeHidden && !mobileMenuOpen
            ? "translate-y-[140%] opacity-0"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div
          className={`flex w-full max-w-[420px] items-center gap-2.5 ${
            chromeHidden && !mobileMenuOpen ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          {/* Primary Frosted Glass Capsule with Expanding Active Pill */}
          <nav
            aria-label="Mobile navigation"
            className="flex flex-1 items-center justify-between gap-1 rounded-full border border-white/80 bg-[#FAF6EF]/58 p-1.5 shadow-[0_14px_38px_rgba(14,74,70,0.16),inset_0_1px_1px_rgba(255,255,255,0.92)] ring-1 ring-[#0E4A46]/10 backdrop-blur-2xl backdrop-saturate-150"
          >
            {navItems.slice(0, 4).map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                    active
                      ? "flex-[1.55] gap-2 bg-[#0E4A46] px-4 text-[#FAF6EF] shadow-[0_6px_18px_rgba(14,74,70,0.28)]"
                      : "flex-1 px-2 text-[#1B2321]/75 hover:bg-white/55 hover:text-[#0E4A46]"
                  }`}
                >
                  <NavIcon name={item.icon} />
                  {active && (
                    <span className="text-[12px] font-semibold tracking-tight whitespace-nowrap">
                      {item.mobileLabel}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Detached Liquid-Glass Menu Orb */}
          {navItems.length > 4 && (() => {
            const inMoreSection = navItems.slice(4).some((n) => n.href === pathname);
            return (
              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close more menu" : "Open more destinations"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className={`relative flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 backdrop-blur-2xl backdrop-saturate-150 ${
                  mobileMenuOpen || inMoreSection
                    ? "border-[#0E4A46]/30 bg-[#0E4A46] text-[#FAF6EF] shadow-[0_12px_28px_rgba(14,74,70,0.32)]"
                    : "border-white/80 bg-[#FAF6EF]/62 text-[#0E4A46] shadow-[0_14px_36px_rgba(14,74,70,0.16),inset_0_1px_1px_rgba(255,255,255,0.92)] ring-1 ring-[#0E4A46]/10 hover:bg-white/80"
                }`}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <LayoutGrid className="h-5 w-5" aria-hidden="true" />
                )}
                {inMoreSection && !mobileMenuOpen && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#C8A252] ring-2 ring-[#0E4A46]"
                  />
                )}
              </button>
            );
          })()}
        </div>
      </div>

      {/* Floating Liquid-Glass Popover Card (Anchored Above the Dock) */}
      {mobileMenuOpen && (() => {
        const profileNav = role === "student" ? navItems.find((n) => n.href === "/student/profile") : undefined;
        const secondaryItems = navItems
          .slice(4)
          .filter((item) => !profileNav || item.href !== profileNav.href);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More portal destinations"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 flex items-end justify-center bg-[#0A2E2B]/26 backdrop-blur-[4px] px-3.5 pb-[calc(max(0.85rem,env(safe-area-inset-bottom))+4.5rem)] md:hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] rounded-[28px] border border-white/80 bg-[#FAF6EF]/82 p-4 shadow-[0_24px_60px_rgba(14,74,70,0.24),inset_0_1px_1px_rgba(255,255,255,0.95)] ring-1 ring-[#0E4A46]/10 backdrop-blur-2xl backdrop-saturate-150 space-y-3.5 max-h-[70dvh] overflow-y-auto"
            >
              {/* Resident / Account Profile Card */}
              {profileNav ? (
                <Link
                  href={profileNav.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between gap-3 rounded-[20px] border p-3 transition-all active:scale-[0.98] ${
                    pathname === profileNav.href
                      ? "border-[#0E4A46] bg-[#0E4A46] text-[#FAF6EF] shadow-[0_8px_20px_rgba(14,74,70,0.24)]"
                      : "border-white/80 bg-white/72 text-[#1B2321] hover:bg-white/95"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        pathname === profileNav.href
                          ? "bg-[#C8A252] text-[#0E4A46]"
                          : "bg-[#0E4A46] text-white"
                      }`}
                    >
                      {getInitials(userName)}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p className="font-heading text-sm font-bold truncate">{userName}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          pathname === profileNav.href ? "text-[#FAF6EF]/80" : "text-[#4B5955]"
                        }`}
                      >
                        Profile, emergency contact & privacy
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 ${
                      pathname === profileNav.href ? "text-[#EBD2A4]" : "text-[#4B5955]"
                    }`}
                    aria-hidden="true"
                  />
                </Link>
              ) : (
                <div className="flex items-center gap-3 rounded-[20px] border border-white/80 bg-white/70 p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0E4A46] text-xs font-bold text-white">
                    {getInitials(userName)}
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="font-heading text-sm font-bold text-[#1B2321] truncate">
                      {userName}
                    </p>
                    <p className="text-[11px] text-[#4B5955] capitalize">
                      {role.replace("_", " ")}
                    </p>
                  </div>
                </div>
              )}

              {/* Symmetrical Frosted Destination Tiles */}
              {secondaryItems.length > 0 && (
                <nav
                  aria-label="Additional portal pages"
                  className={`grid gap-2.5 ${
                    secondaryItems.length === 1 ? "grid-cols-1" : "grid-cols-2"
                  }`}
                >
                  {secondaryItems.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex flex-col items-start gap-2.5 rounded-[20px] border p-3.5 transition-all active:scale-[0.97] ${
                          active
                            ? "border-[#0E4A46] bg-[#0E4A46] text-[#FAF6EF] shadow-[0_8px_20px_rgba(14,74,70,0.24)]"
                            : "border-white/80 bg-white/68 text-[#1B2321] hover:bg-white/95"
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-full ${
                            active
                              ? "bg-white/15 text-[#EBD2A4]"
                              : "bg-[#0E4A46]/10 text-[#0E4A46]"
                          }`}
                        >
                          <NavIcon name={item.icon} />
                        </span>
                        <div className="min-w-0 leading-tight">
                          <span className="block text-xs font-semibold truncate">{item.label}</span>
                          <span
                            className={`mt-0.5 block text-[10px] ${
                              active ? "text-[#FAF6EF]/75" : "text-[#4B5955]"
                            }`}
                          >
                            {item.group}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </nav>
              )}

              {/* Quick Utility Pills */}
              <div className="flex items-center gap-2 pt-1">
                {role === "student" && (
                  <a
                    href="tel:+233275599559"
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-white/80 bg-white/75 px-4 text-xs font-semibold text-[#0E4A46] transition-all active:scale-95 hover:bg-white"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Service Desk</span>
                  </a>
                )}
                {role !== "student" && (
                  <Link
                    href="/profile"
                    aria-label="Open staff profile"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E4A46] text-[11px] font-bold text-[#FAF6EF] ring-2 ring-[#C8A252]/45 shadow-[0_4px_12px_rgba(14,74,70,0.22)] transition-transform active:scale-95"
                  >
                    {getInitials(userName)}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#E8BDBD]/80 bg-[#FBEAEA]/85 px-4 text-xs font-semibold text-[#8B2323] transition-all active:scale-95 hover:bg-[#FBEAEA]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{signingOut ? "Signing out…" : "Sign out"}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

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
            className="w-full max-w-lg rounded-[14px] border border-[#DFD6C5] bg-[#FAF6EF] p-3 shadow-xl"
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
                    className="flex items-center justify-between px-2.5 py-2.5 text-sm hover:bg-[#F2ECE0] rounded-[8px]"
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
    </div>
  );
}
