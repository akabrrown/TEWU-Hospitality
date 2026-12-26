"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Student (Checked In)", email: "ama.asante@ug.edu.gh", sub: "Room 034 · Paid" },
  { label: "Student (Paying)", email: "kwesi.appiah@upsa.edu.gh", sub: "Room 014 · MoMo Queue" },
  { label: "Student (New)", email: "akua.baffour@ug.edu.gh", sub: "Pick Room & Bed" },
  { label: "Manager", email: "manager@tewuhospitality.gh", sub: "Floor Map & Approvals" },
  { label: "Porter", email: "porter@tewuhospitality.gh", sub: "Offline Ops & Visitors" },
  { label: "Owner", email: "owner@tewuhospitality.gh", sub: "Revenue & Arrears" },
  { label: "Laundry Staff", email: "laundry@tewuhospitality.gh", sub: "Laundry Board" },
  { label: "Super Admin", email: "admin@tewuhospitality.gh", sub: "Settings & Audit Log" },
];

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showRoles, setShowRoles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function doLogin(id: string, pwd: string) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: id, password: pwd }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Check your email/phone and password.");
        return;
      }
      router.push(json.data.redirectTo);
      router.refresh();
    } catch {
      setError("Connection lost. Check your internet and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doLogin(identifier, password);
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-12 bg-[#FAF6EF] text-[#1B2321]">
      {/* Left Visual Column */}
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden bg-[#0E4A46] p-10 text-white">
        <Image
          src="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1400&q=85"
          alt="Sunlit student bedroom at Tewu Hospitality"
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E4A46]/95 via-[#0E4A46]/40 to-[#0E4A46]/30" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white text-[#0E4A46]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg font-bold tracking-tight">
              Tewu Hospitality
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Accra, Ghana
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="font-heading text-4xl font-bold leading-[1.12]">
            Welcome back to your residence.
          </h2>
          <p className="text-sm text-white/85">
            Manage your room, Mobile Money payments, receipts, and laundry in one place.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-6 flex flex-col justify-between px-4 py-6 sm:px-10 lg:px-16">
        {/* Top Nav */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 lg:invisible">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold text-[#0E4A46]">
              Tewu Hospitality
            </span>
          </Link>
          <Link
            href="/register"
            className="text-sm font-semibold text-[#0E4A46] hover:text-[#B34E28] transition-colors"
          >
            New student? Create account →
          </Link>
        </div>

        {/* Centered Form */}
        <main className="mx-auto w-full max-w-[420px] py-10 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-heading text-3xl font-bold text-[#0E4A46]">
              Sign in
            </h1>
            <p className="text-sm text-[#4B5955]">
              Use your registered email or 10-digit Ghana mobile number.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="identifier" className="block text-sm font-medium text-[#1B2321]">
                Email or phone
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ama.asante@ug.edu.gh or 0551002001"
                className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4 text-[#1B2321] placeholder:text-[#4B5955]/60 focus:border-[#0E4A46]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-[#1B2321]">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white pl-4 pr-12 text-[#1B2321] focus:border-[#0E4A46]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-[8px] text-[#4B5955] hover:bg-[#F2ECE0]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#0E4A46] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Clean Collapsible Staging Role Switcher */}
          <div className="border-t border-[#DFD6C5] pt-5">
            <button
              type="button"
              onClick={() => setShowRoles((v) => !v)}
              aria-expanded={showRoles}
              className="flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-xs font-medium text-[#4B5955] hover:bg-[#F2ECE0]/70 hover:text-[#1B2321] transition-colors"
            >
              <span>Preview portal as Student or Staff role</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showRoles ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {showRoles && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => doLogin(acc.email, "Tewu@2026")}
                    className="flex flex-col items-start rounded-[8px] border border-[#DFD6C5] bg-white px-3 py-2 text-left hover:border-[#0E4A46] transition-colors disabled:opacity-60"
                  >
                    <span className="text-xs font-semibold text-[#1B2321]">{acc.label}</span>
                    <span className="text-[11px] text-[#4B5955] truncate w-full">{acc.sub}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </main>

        {/* Subtle Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFD6C5] pt-4 text-xs text-[#4B5955]">
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-[#0E4A46]">Terms</Link>
            <Link href="/privacy" className="hover:text-[#0E4A46]">Privacy</Link>
          </div>
          <span>Powered by Codey Dev</span>
        </footer>
      </div>
    </div>
  );
}
