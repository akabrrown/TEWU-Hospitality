"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const LEFT_LINKS = [
  { href: "#rooms", label: "Rooms" },
  { href: "#spaces", label: "Spaces" },
  { href: "#location", label: "Location" },
];

export function EditorialHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled ? "px-3 pt-3 sm:px-6" : "px-4 pt-5 sm:px-8"
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between rounded-full border transition-all duration-300 backdrop-blur-md ${
            scrolled
              ? "max-w-[1040px] border-[#DFD6C5] bg-[#FAF6EF]/96 px-5 py-2.5 text-[#1B2321] shadow-[0_10px_30px_rgba(14,74,70,0.1)]"
              : "max-w-[1220px] border-white/18 bg-[#0E4A46]/82 px-5 py-2.5 text-white shadow-[0_10px_32px_rgba(0,0,0,0.24)]"
          }`}
        >
          {/* Left: Architectural Nav Links (Desktop) / Menu Trigger (Mobile) */}
          <div className="flex flex-1 items-center gap-6">
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className={`md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                scrolled ? "hover:bg-[#F2ECE0]" : "hover:bg-white/15"
              }`}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-[0.14em]">
              {LEFT_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition-opacity hover:opacity-70 ${
                    scrolled ? "text-[#1B2321]" : "text-white/95"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center: Boutique Residence Wordmark */}
          <Link
            href="/"
            className="flex flex-col items-center text-center leading-none shrink-0"
          >
            <span
              className={`font-heading text-lg sm:text-xl font-bold tracking-[0.22em] uppercase transition-colors ${
                scrolled ? "text-[#0E4A46]" : "text-white"
              }`}
            >
              TEWU
            </span>
            <span
              className={`mt-0.5 text-[9px] font-medium uppercase tracking-[0.28em] transition-colors ${
                scrolled ? "text-[#4B5955]" : "text-white/75"
              }`}
            >
              Hospitality · Accra
            </span>
          </Link>

          {/* Right: Minimal Actions */}
          <div className="flex flex-1 items-center justify-end gap-2 sm:gap-4">
            <Link
              href="/login"
              className={`hidden sm:inline-flex min-h-[38px] items-center px-3 text-xs font-semibold uppercase tracking-[0.12em] transition-opacity hover:opacity-75 ${
                scrolled ? "text-[#1B2321]" : "text-white"
              }`}
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className={`inline-flex min-h-[38px] items-center rounded-full px-4 sm:px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                scrolled
                  ? "bg-[#0E4A46] text-white hover:bg-[#0A3835]"
                  : "bg-[#FAF6EF] text-[#0E4A46] hover:bg-white"
              }`}
            >
              Reserve
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Editorial Drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0E4A46] p-6 text-white md:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="font-heading text-lg font-bold tracking-[0.22em] uppercase">
              TEWU
            </span>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-5">
            {[
              { href: "#rooms", label: "Rooms" },
              { href: "#spaces", label: "Spaces" },
              { href: "#location", label: "Location" },
              { href: "/house-rules", label: "House Rules" },
              { href: "/login", label: "Resident Sign In" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="font-heading text-3xl font-bold tracking-tight hover:text-[#EBD2A4] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="space-y-3 border-t border-white/15 pt-5">
            <Link
              href="/register"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#B34E28] text-sm font-semibold text-white"
            >
              Reserve Your Bed
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
