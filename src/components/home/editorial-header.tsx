"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LEFT_LINKS = [
  { href: "/", label: "Home" },
  { href: "/rooms", label: "Rooms" },
  { href: "/about", label: "About Us" },
  { href: "/gallery", label: "Gallery" },
];

export function EditorialHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      setScrolled(y > 32);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function getPillStyle(href: string) {
    const isActive = pathname === href;
    if (isActive) {
      return "border border-[#0E4A46] bg-[#0E4A46]/10 text-[#0E4A46]";
    }
    return scrolled
      ? "border border-[#D5CBB7] bg-white text-[#1B2321] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#0E4A46] hover:text-[#0E4A46]"
      : "border border-[#DFD6C5]/85 bg-white/80 text-[#1B2321] hover:border-[#0E4A46] hover:bg-white hover:text-[#0E4A46]";
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          className={`mx-auto flex items-center justify-between rounded-full border border-[#DFD6C5] bg-[#FAF6EF]/96 backdrop-blur-md transition-all duration-300 ${
            scrolled
              ? "max-w-[1140px] px-4 py-2 shadow-[0_12px_32px_rgba(14,74,70,0.14)]"
              : "max-w-[1260px] px-5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
          }`}
        >
          {/* Left: Rooms · About Us · Gallery */}
          <div className="flex flex-1 items-center gap-2">
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD6C5] bg-white text-[#1B2321] hover:border-[#0E4A46] transition-colors"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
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
            className="flex flex-col items-center text-center leading-none shrink-0 px-3"
          >
            <span className="font-heading text-lg sm:text-xl font-bold tracking-[0.22em] uppercase text-[#0E4A46]">
              TEWU
            </span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.24em] text-[#4B5955]">
              Hospitality · Accra
            </span>
          </Link>

          {/* Right: Contact Us · Sign in · Reserve */}
          <div className="flex flex-1 items-center justify-end gap-2">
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
              className="inline-flex min-h-[38px] items-center rounded-full border border-[#0E4A46] bg-[#0E4A46] px-4 sm:px-5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] text-white whitespace-nowrap hover:bg-[#0A3835] transition-colors"
            >
              Reserve
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Full-Screen Editorial Drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0E4A46] p-6 text-white lg:hidden"
        >
          <div className="flex items-center justify-between">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="font-heading text-lg font-bold tracking-[0.22em] uppercase"
            >
              TEWU
            </Link>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-5">
            {[
              { href: "/", label: "Home" },
              { href: "/rooms", label: "Rooms" },
              { href: "/about", label: "About Us" },
              { href: "/gallery", label: "Gallery" },
              { href: "/contact", label: "Contact Us" },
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
