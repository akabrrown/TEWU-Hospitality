"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
} from "lucide-react";
import { loginSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";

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

type LoginFieldErrors = {
  identifier?: string;
  password?: string;
};

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showRoles, setShowRoles] = useState(false);
  const [activeDemoEmail, setActiveDemoEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validateField(field: keyof LoginFieldErrors, value: string) {
    const candidate = {
      identifier: field === "identifier" ? value : identifier,
      password: field === "password" ? value : password,
    };
    const parsed = loginSchema.safeParse(candidate);
    if (parsed.success) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
      return;
    }
    const errs = parsed.error.flatten().fieldErrors;
    setFieldErrors((prev) => ({
      ...prev,
      [field]: errs[field]?.[0],
    }));
  }

  async function doLogin(id: string, pwd: string) {
    const parsed = loginSchema.safeParse({ identifier: id, password: pwd });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        identifier: errs.identifier?.[0],
        password: errs.password?.[0],
      });
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          setFieldErrors({
            identifier: json.errors.identifier?.[0],
            password: json.errors.password?.[0],
          });
        }
        setError(json.detail ?? "Check your email/phone and password.");
        setActiveDemoEmail(null);
        return;
      }
      // Full navigation ensures fresh HTTP-only session cookie is sent without stale RSC redirect cache
      window.location.assign(json.data.redirectTo);
    } catch {
      setError("Connection lost. Check your internet and try again.");
      setActiveDemoEmail(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doLogin(identifier, password);
  }

  return (
    <div className="min-h-dvh flex flex-col lg:grid lg:grid-cols-12 bg-[#FAF6EF] text-[#1B2321]">
      {/* Mobile & Tablet Residence Photo Banner (< lg) */}
      <div className="relative lg:hidden h-[205px] sm:h-[240px] shrink-0 overflow-hidden bg-[#0E4A46] text-white">
        <Image
          src="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85"
          alt="Sunlit student bedroom at Tewu Hospitality"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A2E2B]/65 via-[#0E4A46]/45 to-[#0E4A46]/95" />

        <div className="relative z-10 flex h-full flex-col justify-between px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-11 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[36px] items-center rounded-full border border-white/30 bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/25"
            >
              Create account →
            </Link>
          </div>

          <div className="space-y-0.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#EBD2A4]">
              TEWU HOSPITALITY · KINSHASHA AVE
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Welcome back.
            </h2>
          </div>
        </div>
      </div>

      {/* Left Visual Column (Desktop lg+) */}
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
      <div className="relative z-10 -mt-7 lg:mt-0 flex-1 lg:col-span-6 flex flex-col justify-between rounded-t-[28px] lg:rounded-none bg-white lg:bg-[#FAF6EF] px-5 pt-6 pb-6 sm:px-10 lg:px-16 shadow-[0_-12px_36px_rgba(14,74,70,0.14)] lg:shadow-none">
        {/* Desktop Top Navigation Row */}
        <div className="hidden lg:flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46] hover:text-[#0E4A46] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <Link
            href="/register"
            className="text-sm font-semibold text-[#0E4A46] hover:text-[#B34E28] transition-colors"
          >
            Create account →
          </Link>
        </div>

        <main className="mx-auto w-full max-w-[420px] py-2 lg:py-10 space-y-5 sm:space-y-6">
          <div className="space-y-1">
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Sign in
            </h1>
            <p className="text-xs sm:text-sm text-[#4B5955]">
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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="identifier" className="block text-sm font-medium text-[#1B2321] mb-1.5">
                Email or phone
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={fieldErrors.identifier ? "identifier-error" : undefined}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) validateField("identifier", e.target.value);
                }}
                onBlur={(e) => validateField("identifier", e.target.value)}
                placeholder="ama.asante@ug.edu.gh or 0551002001"
                className={fieldInputClass(Boolean(fieldErrors.identifier))}
              />
              <FieldError id="identifier-error" message={fieldErrors.identifier} />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#1B2321] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) validateField("password", e.target.value);
                  }}
                  onBlur={(e) => validateField("password", e.target.value)}
                  placeholder="••••••••"
                  className={fieldInputClass(Boolean(fieldErrors.password), "pr-12")}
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
              <FieldError id="password-error" message={fieldErrors.password} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors disabled:opacity-60"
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
                {DEMO_ACCOUNTS.map((acc) => {
                  const isBusy = activeDemoEmail === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setActiveDemoEmail(acc.email);
                        setIdentifier(acc.email);
                        void doLogin(acc.email, "Tewu@2026");
                      }}
                      className="flex flex-col items-start rounded-[8px] border border-[#DFD6C5] bg-white px-3 py-2 text-left hover:border-[#0E4A46] transition-colors disabled:opacity-60"
                    >
                      <span className="text-xs font-semibold text-[#1B2321] flex items-center gap-1.5">
                        {isBusy && <Loader2 className="h-3 w-3 animate-spin text-[#0E4A46]" />}
                        {acc.label}
                      </span>
                      <span className="text-[11px] text-[#4B5955] truncate w-full">{acc.sub}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </main>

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
