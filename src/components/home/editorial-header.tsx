"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  Building2,
  FileText,
  Home,
  Images,
  LogIn,
  Menu,
  Phone,
  X,
} from "lucide-react";

const LEFT_LINKS = [
  { href: "/", label: "Home" },
  { href: "/rooms", label: "Rooms" },
  { href: "/how-to-apply", label: "How to apply" },
  { href: "/about", label: "About Us" },
  { href: "/gallery", label: "Gallery" },
];

const MOBILE_LINKS = [
  { href: "/", label: "Home", hint: "Overview", icon: Home },
  { href: "/rooms", label: "Rooms", hint: "5 categories", icon: BedDouble },
  { href: "/how-to-apply", label: "How to apply", hint: "4 simple steps", icon: FileText },
  { href: "/about", label: "About Us", hint: "Our residence", icon: Building2 },
  { href: "/gallery", label: "Gallery", hint: "Photo tour", icon: Images },
  { href: "/contact", label: "Contact Us", hint: "Kinshasha Ave", icon: Phone },
];

export function EditorialHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let lastY =
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const onScroll = () => {
      const y =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      setScrolled(y > 32);
      if (idleTimer) clearTimeout(idleTimer);

      if (y <= 24) {
        setHeaderHidden(false);
      } else {
        // Hide only while actively scrolling down; always reveal after scroll stops.
        if (y > lastY + 4) {
          setHeaderHidden(true);
        } else if (y < lastY - 4) {
          setHeaderHidden(false);
        }
        idleTimer = setTimeout(() => {
          setHeaderHidden(false);
        }, 220);
      }
      lastY = y;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (idleTimer) clearTimeout(idleTimer);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const startY = window.scrollY;
    let touchStartY: number | null = null;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 10) setMenuOpen(false);
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 8) setMenuOpen(false);
    };
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY === null) return;
      const curY = e.touches[0]?.clientY ?? touchStartY;
      if (Math.abs(curY - touchStartY) > 14) setMenuOpen(false);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [menuOpen]);

  function getPillStyle(href: string) {
    const isActive = pathname === href;
    if (isActive) {
      return "border border-[#0E4A46] bg-[#0E4A46]/10 text-[#0E4A46]";
    }
    return scrolled
      ? "border border-[#D5CBB7] bg-white text-[#1B2321] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#0E4A46] hover:text-[#0E4A46]"
      : "border border-[#DFD6C5]/85 bg-white/85 text-[#1B2321] hover:border-[#0E4A46] hover:bg-white hover:text-[#0E4A46]";
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-6 sm:pt-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          headerHidden && !menuOpen
            ? "-translate-y-[140%] opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-2 rounded-full border border-white/80 bg-[#FAF6EF]/84 ring-1 ring-[#0E4A46]/10 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 ${
            scrolled
              ? "max-w-[1140px] px-2.5 py-1.5 sm:px-4 sm:py-2 shadow-[0_12px_32px_rgba(14,74,70,0.16),inset_0_1px_1px_rgba(255,255,255,0.92)]"
              : "max-w-[1260px] px-2.5 py-1.5 sm:px-5 sm:py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.14),inset_0_1px_1px_rgba(255,255,255,0.92)]"
          }`}
        >
          {/* Left: Mobile Menu Orb / Desktop Nav Pills */}
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className={`lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all active:scale-95 ${
                menuOpen
                  ? "border-[#0E4A46] bg-[#0E4A46] text-[#FAF6EF] shadow-[0_6px_16px_rgba(14,74,70,0.28)]"
                  : "border-[#DFD6C5] bg-white/90 text-[#0E4A46] hover:border-[#0E4A46]"
              }`}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <nav aria-label="Primary" className="hidden lg:flex items-center gap-2">
              {LEFT_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] whitespace-nowrap transition-all ${getPillStyle(item.href)}`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center: Boutique Residence Wordmark */}
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex flex-col items-center text-center leading-none shrink-0 px-1.5 sm:px-3"
          >
            <span className="font-heading text-base sm:text-xl font-extrabold tracking-[0.22em] uppercase text-[#0E4A46]">
              TEWU
            </span>
            <span className="mt-0.5 text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.22em] text-[#4B5955] whitespace-nowrap">
              Hospitality
            </span>
          </Link>

          {/* Right: Contact Us · Sign in · Reserve */}
          <div className="flex flex-1 items-center justify-end gap-2 min-w-0">
            <Link
              href="/contact"
              className={`hidden lg:inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] whitespace-nowrap transition-all ${getPillStyle("/contact")}`}
            >
              Contact Us
            </Link>
            <Link
              href="/login"
              className={`hidden sm:inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] whitespace-nowrap transition-all ${getPillStyle("/login")}`}
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-[38px] items-center rounded-full border border-[#0E4A46] bg-[#0E4A46] px-3.5 sm:px-5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white whitespace-nowrap hover:bg-[#0A3835] transition-colors active:scale-95"
            >
              Reserve
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Floating Liquid-Glass Navigation Sheet */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 flex items-start justify-center bg-[#0A2E2B]/30 backdrop-blur-[4px] px-3 pt-[calc(max(0.65rem,env(safe-area-inset-top))+4.25rem)] pb-6 lg:hidden overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-[26px] border border-white/85 bg-[#FAF6EF]/92 p-4 shadow-[0_24px_60px_rgba(14,74,70,0.24),inset_0_1px_1px_rgba(255,255,255,0.95)] ring-1 ring-[#0E4A46]/10 backdrop-blur-2xl backdrop-saturate-150 space-y-4"
          >
            {/* Friendly Navigation Grid */}
            <nav aria-label="Mobile links" className="grid grid-cols-2 gap-2.5">
              {MOBILE_LINKS.map((item, idx) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                const isLastOdd =
                  MOBILE_LINKS.length % 2 === 1 && idx === MOBILE_LINKS.length - 1;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-[18px] border p-3 transition-all active:scale-[0.98] ${
                      isLastOdd ? "col-span-2" : ""
                    } ${
                      active
                        ? "border-[#0E4A46] bg-[#0E4A46] text-[#FAF6EF] shadow-[0_8px_20px_rgba(14,74,70,0.22)]"
                        : "border-white/85 bg-white/80 text-[#1B2321] hover:bg-white"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        active
                          ? "bg-white/15 text-[#EBD2A4]"
                          : "bg-[#0E4A46]/10 text-[#0E4A46]"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <span className="block text-sm font-semibold truncate">
                        {item.label}
                      </span>
                      <span
                        className={`mt-0.5 block text-[11px] truncate ${
                          active ? "text-[#FAF6EF]/75" : "text-[#4B5955]"
                        }`}
                      >
                        {item.hint}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </nav>

            {/* Primary Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#0E4A46] transition-all active:scale-95 hover:border-[#0E4A46]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resident Sign In</span>
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-4 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(179,78,40,0.28)] transition-all active:scale-95 hover:bg-[#963F1E]"
              >
                <span>Reserve Bed</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Subtle Front Desk Strip */}
            <div className="flex items-center justify-between gap-2 border-t border-[#DFD6C5]/80 pt-3 px-1 text-[11px] text-[#4B5955]">
              <span>Kinshasha Avenue · Accra</span>
              <a
                href="tel:+233275599559"
                className="font-semibold text-[#0E4A46] hover:underline"
              >
                027 559 9559
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
