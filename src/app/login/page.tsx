"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Lock } from "lucide-react";
import { SiteFooter } from "@/components/ui/footer";

const DEMO_ACCOUNTS = [
  { label: "Student (Active)", email: "ama.asante@ug.edu.gh", role: "Room 034 · Paid" },
  { label: "Student (Pending Pay)", email: "kwesi.appiah@upsa.edu.gh", role: "Room 014 · 4-Step Timeline" },
  { label: "Student (New Apply)", email: "akua.baffour@ug.edu.gh", role: "Ready to Apply" },
  { label: "Manager", email: "manager@tewuhospitality.gh", role: "Floor Map & Payment Queue" },
  { label: "Porter", email: "porter@tewuhospitality.gh", role: "Offline Ops & Visitors" },
  { label: "Owner", email: "owner@tewuhospitality.gh", role: "Revenue & Arrears" },
  { label: "Laundry Staff", email: "laundry@tewuhospitality.gh", role: "4-Column Laundry Board" },
  { label: "Super Admin", email: "admin@tewuhospitality.gh", role: "Audit Log & Settings" },
];

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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
        setError(json.detail ?? "Sign in failed. Check your email or password.");
        return;
      }
      router.push(json.data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doLogin(identifier, password);
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <header className="border-b border-[#DFD6C5] bg-[#FAF6EF]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold text-[#0E4A46]">
              Tewu Hospitality
            </span>
          </Link>
          <Link href="/register" className="text-sm font-medium text-[#0E4A46] hover:underline">
            New student? Register
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center gap-8 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:py-16">
        <section className="w-full lg:max-w-md rounded-[10px] border border-[#DFD6C5] bg-white p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
              Sign in to TEWU HMS
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Enter your registered email address or Ghana phone number.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-3.5 py-2.5 text-sm text-[#8B2323]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="identifier" className="block text-sm font-medium text-[#1B2321] mb-1">
                Email or phone number
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. ama.asante@ug.edu.gh or 0551002001"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 py-2 text-[#1B2321] placeholder:text-[#4B5955]/70"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#1B2321] mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 py-2 text-[#1B2321]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#0E4A46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Sign in</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Staging Quick Role Access */}
        <section className="flex-1 rounded-[10px] border border-[#DFD6C5] bg-[#F2ECE0]/70 p-6">
          <h2 className="font-heading text-base font-bold text-[#0E4A46]">
            Staging Role Preview (6 Roles)
          </h2>
          <p className="mt-1 text-xs text-[#4B5955]">
            Click any role below to sign in with the seeded staging password (<code className="rounded bg-white px-1 py-0.5">Tewu@2026</code>) and inspect its permission boundaries.
          </p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => doLogin(acc.email, "Tewu@2026")}
                className="flex flex-col items-start rounded-[8px] border border-[#DFD6C5] bg-white p-3 text-left hover:border-[#0E4A46] transition-colors disabled:opacity-60"
              >
                <span className="text-sm font-semibold text-[#1B2321]">{acc.label}</span>
                <span className="text-xs text-[#4B5955]">{acc.role}</span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
