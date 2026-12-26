"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from "lucide-react";

const INSTITUTIONS = [
  { id: "inst-ug", name: "University of Ghana, Legon", short: "UG Legon" },
  { id: "inst-upsa", name: "UPSA, Accra", short: "UPSA" },
  { id: "inst-gimpa", name: "GIMPA", short: "GIMPA" },
  { id: "inst-gctu", name: "GCTU", short: "GCTU" },
  { id: "inst-knust-acc", name: "KNUST Accra City", short: "KNUST" },
];

const STEPS = [
  { num: 1, title: "Account" },
  { num: 2, title: "University" },
  { num: 3, title: "Safety" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    institutionId: "inst-ug",
    programme: "",
    level: "Level 100",
    studentNumber: "",
    dateOfBirth: "2005-06-15",
    emergencyContactName: "",
    emergencyContactPhone: "",
    guardianName: "",
    guardianPhone: "",
    acceptTerms: false,
    acceptPrivacy: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isMinor = useMemo(() => {
    if (!form.dateOfBirth) return false;
    const dob = new Date(form.dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
    return age < 18;
  }, [form.dateOfBirth]);

  function nextStep() {
    setError(null);
    if (step === 1) {
      if (form.fullName.trim().length < 2) return setError("Enter your full legal name.");
      if (!form.email.includes("@")) return setError("Enter a valid email address.");
      if (!/^0\d{9}$|^\+233\d{9}$/.test(form.phone.trim())) {
        return setError("Enter a valid 10-digit Ghana phone number (e.g. 0241234567).");
      }
      if (form.password.length < 8) return setError("Password must be at least 8 characters.");
      setStep(2);
    } else if (step === 2) {
      if (form.programme.trim().length < 2) return setError("Enter your programme of study.");
      if (form.studentNumber.trim().length < 3) return setError("Enter your student ID number.");
      setStep(3);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Check your details and try again.");
        return;
      }
      router.push(json.data.redirectTo);
      router.refresh();
    } catch {
      setError("Connection lost while creating your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-12 bg-[#FAF6EF] text-[#1B2321]">
      {/* Left Visual Column */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-[#0E4A46] p-10 text-white">
        <Image
          src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1400&q=85"
          alt="Bright student room at Tewu Hospitality"
          fill
          priority
          sizes="42vw"
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E4A46]/95 via-[#0E4A46]/40 to-[#0E4A46]/30" />

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white text-[#0E4A46]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg font-bold tracking-tight">
              Tewu Hospitality
            </span>
          </Link>
        </div>

        <div className="relative z-10 space-y-4">
          <h2 className="font-heading text-3xl font-bold leading-[1.15]">
            Reserve your bed for 2026/2027.
          </h2>
          <ul className="space-y-2 text-sm text-white/90">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[#8CD9A8]" aria-hidden="true" />
              <span>79 rooms · 5 room types</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[#8CD9A8]" aria-hidden="true" />
              <span>48-hour hold on your bed</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[#8CD9A8]" aria-hidden="true" />
              <span>Pay via Mobile Money or card</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Right Onboarding Column */}
      <div className="lg:col-span-7 flex flex-col justify-between px-4 py-6 sm:px-10 lg:px-16">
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
            href="/login"
            className="text-sm font-semibold text-[#0E4A46] hover:text-[#B34E28] transition-colors"
          >
            Have an account? Sign in →
          </Link>
        </div>

        <main className="mx-auto w-full max-w-[480px] py-8 space-y-6">
          {/* Compact 3-Step Indicator */}
          <div className="space-y-4">
            <ol className="flex items-center gap-2">
              {STEPS.map((s) => {
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <li key={s.num} className="flex-1">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        done || active ? "bg-[#0E4A46]" : "bg-[#DFD6C5]"
                      }`}
                    />
                    <span
                      className={`mt-1.5 block text-xs font-medium ${
                        active ? "text-[#0E4A46] font-semibold" : "text-[#4B5955]"
                      }`}
                    >
                      {s.num}. {s.title}
                    </span>
                  </li>
                );
              })}
            </ol>

            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0E4A46]">
              {step === 1
                ? "Create your account"
                : step === 2
                  ? "Your university details"
                  : "Emergency contact & terms"}
            </h1>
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
            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="fullName" className="block text-sm font-medium">
                    Full legal name
                  </label>
                  <input
                    id="fullName"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Ama Asante"
                    className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="block text-sm font-medium">
                      Email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@ug.edu.gh"
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="phone" className="block text-sm font-medium">
                      Ghana mobile
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="0241234567"
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="block text-sm font-medium">
                    Password (min 8 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Create a strong password"
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white pl-4 pr-12"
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
                  type="button"
                  onClick={nextStep}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#0E4A46] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A3835]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-2">
                  <span className="block text-sm font-medium">Institution</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {INSTITUTIONS.map((inst) => {
                      const active = form.institutionId === inst.id;
                      return (
                        <button
                          key={inst.id}
                          type="button"
                          onClick={() => setForm({ ...form, institutionId: inst.id })}
                          className={`min-h-[44px] rounded-[8px] border px-3 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                              : "border-[#DFD6C5] bg-white text-[#1B2321] hover:border-[#0E4A46]"
                          }`}
                        >
                          {inst.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="programme" className="block text-sm font-medium">
                    Programme of study
                  </label>
                  <input
                    id="programme"
                    required
                    value={form.programme}
                    onChange={(e) => setForm({ ...form, programme: e.target.value })}
                    placeholder="BSc Computer Science"
                    className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="studentNumber" className="block text-sm font-medium">
                      Student ID number
                    </label>
                    <input
                      id="studentNumber"
                      required
                      value={form.studentNumber}
                      onChange={(e) => setForm({ ...form, studentNumber: e.target.value })}
                      placeholder="UG10928411"
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="level" className="block text-sm font-medium">
                      Level
                    </label>
                    <select
                      id="level"
                      value={form.level}
                      onChange={(e) => setForm({ ...form, level: e.target.value })}
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-3.5"
                    >
                      {["Level 100", "Level 200", "Level 300", "Level 400", "Postgraduate"].map((lvl) => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#DFD6C5] bg-white px-4 text-sm font-medium text-[#1B2321] hover:border-[#0E4A46]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835]"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="dob" className="block text-sm font-medium">
                    Date of birth
                  </label>
                  <input
                    id="dob"
                    type="date"
                    required
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="emergencyName" className="block text-sm font-medium">
                      Emergency contact
                    </label>
                    <input
                      id="emergencyName"
                      required
                      value={form.emergencyContactName}
                      onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                      placeholder="Parent or next of kin"
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="emergencyPhone" className="block text-sm font-medium">
                      Emergency phone
                    </label>
                    <input
                      id="emergencyPhone"
                      type="tel"
                      required
                      value={form.emergencyContactPhone}
                      onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                      placeholder="0209998877"
                      className="w-full min-h-[48px] rounded-[10px] border border-[#DFD6C5] bg-white px-4"
                    />
                  </div>
                </div>

                {isMinor && (
                  <div className="rounded-[10px] border border-[#EBD2A4] bg-[#FBF1DF] p-4 space-y-3">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#7A4B07]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>Guardian details required (under 18)</span>
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        aria-label="Guardian full name"
                        required={isMinor}
                        placeholder="Guardian full name"
                        value={form.guardianName}
                        onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                        className="w-full min-h-[44px] rounded-[8px] border border-[#DFD6C5] bg-white px-3.5 text-sm"
                      />
                      <input
                        aria-label="Guardian phone"
                        required={isMinor}
                        placeholder="Guardian phone"
                        value={form.guardianPhone}
                        onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                        className="w-full min-h-[44px] rounded-[8px] border border-[#DFD6C5] bg-white px-3.5 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 pt-1 text-xs text-[#4B5955]">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.acceptTerms}
                      onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                      className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
                    />
                    <span>
                      I accept the{" "}
                      <Link href="/terms" className="font-semibold text-[#0E4A46] underline">
                        Accommodation Terms
                      </Link>
                      .
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.acceptPrivacy}
                      onChange={(e) => setForm({ ...form, acceptPrivacy: e.target.checked })}
                      className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
                    />
                    <span>
                      I accept the{" "}
                      <Link href="/privacy" className="font-semibold text-[#0E4A46] underline">
                        Privacy Notice
                      </Link>
                      .
                    </span>
                  </label>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#DFD6C5] bg-white px-4 text-sm font-medium text-[#1B2321] hover:border-[#0E4A46]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !form.acceptTerms || !form.acceptPrivacy}
                    className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Creating account…</span>
                      </>
                    ) : (
                      <span>Create Account</span>
                    )}
                  </button>
                </div>
              </>
            )}
          </form>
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
