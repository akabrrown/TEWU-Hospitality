"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Loader2, ShieldAlert } from "lucide-react";
import { SiteFooter } from "@/components/ui/footer";

const INSTITUTIONS = [
  { id: "inst-ug", name: "University of Ghana, Legon" },
  { id: "inst-upsa", name: "University of Professional Studies, Accra" },
  { id: "inst-gimpa", name: "GIMPA" },
  { id: "inst-gctu", name: "Ghana Communication Technology University" },
  { id: "inst-knust-acc", name: "KNUST Accra City Campus" },
];

export default function RegisterPage() {
  const router = useRouter();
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
        setError(json.detail ?? "Registration failed. Review highlighted fields.");
        return;
      }
      router.push(json.data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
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
          <Link href="/login" className="text-sm font-medium text-[#0E4A46] hover:underline">
            Already registered? Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-8 sm:px-6">
        <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 sm:p-8">
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            Create Student Account
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Complete your academic details once, then submit your accommodation application for 2026/2027 Semester 1.
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-3.5 py-2.5 text-sm text-[#8B2323]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium mb-1">Full legal name</label>
                <input
                  id="fullName"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="dob" className="block text-sm font-medium mb-1">Date of birth</label>
                <input
                  id="dob"
                  type="date"
                  required
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1">Email address</label>
                <input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium mb-1">Ghana mobile number</label>
                <input
                  id="phone"
                  type="tel"
                  required
                  placeholder="0241234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="institution" className="block text-sm font-medium mb-1">Institution</label>
                <select
                  id="institution"
                  value={form.institutionId}
                  onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
                >
                  {INSTITUTIONS.map((inst) => (
                    <option key={inst.id} value={inst.id}>{inst.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="studentNumber" className="block text-sm font-medium mb-1">Student ID number</label>
                <input
                  id="studentNumber"
                  required
                  value={form.studentNumber}
                  onChange={(e) => setForm({ ...form, studentNumber: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="programme" className="block text-sm font-medium mb-1">Programme</label>
                <input
                  id="programme"
                  required
                  placeholder="e.g. BSc Computer Science"
                  value={form.programme}
                  onChange={(e) => setForm({ ...form, programme: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="level" className="block text-sm font-medium mb-1">Academic level</label>
                <select
                  id="level"
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
                >
                  {["Level 100", "Level 200", "Level 300", "Level 400", "Postgraduate"].map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="emergencyName" className="block text-sm font-medium mb-1">Emergency contact name</label>
                <input
                  id="emergencyName"
                  required
                  value={form.emergencyContactName}
                  onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="emergencyPhone" className="block text-sm font-medium mb-1">Emergency contact phone</label>
                <input
                  id="emergencyPhone"
                  type="tel"
                  required
                  placeholder="0209998877"
                  value={form.emergencyContactPhone}
                  onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
                />
              </div>
            </div>

            {isMinor && (
              <div className="rounded-[10px] border border-[#EBD2A4] bg-[#FBF1DF] p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#7A4B07]">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>Parent or Guardian Consent Required (Under 18)</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="guardianName" className="block text-xs font-medium mb-1">Guardian full name</label>
                    <input
                      id="guardianName"
                      required={isMinor}
                      value={form.guardianName}
                      onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                      className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-white px-3"
                    />
                  </div>
                  <div>
                    <label htmlFor="guardianPhone" className="block text-xs font-medium mb-1">Guardian phone</label>
                    <input
                      id="guardianPhone"
                      required={isMinor}
                      value={form.guardianPhone}
                      onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                      className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-white px-3"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1">Password (min 8 characters)</label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              />
            </div>

            {/* Separate unticked consent checkboxes (TEWU-COMP-01 §5) */}
            <div className="space-y-2.5 border-t border-[#DFD6C5] pt-4 text-sm">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#0E4A46]"
                />
                <span>
                  I have read and accept the{" "}
                  <Link href="/terms" className="font-medium text-[#0E4A46] underline">
                    Accommodation Terms (v1.0)
                  </Link>
                  , including that bookings do not auto-renew and all payments require management approval.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.acceptPrivacy}
                  onChange={(e) => setForm({ ...form, acceptPrivacy: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#0E4A46]"
                />
                <span>
                  I have read the{" "}
                  <Link href="/privacy" className="font-medium text-[#0E4A46] underline">
                    Privacy Notice (v1.0)
                  </Link>{" "}
                  explaining how Tewu Hospitality handles student records under Ghana&apos;s Data Protection Act.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !form.acceptTerms || !form.acceptPrivacy}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#B34E28] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Creating account…</span>
                </>
              ) : (
                <span>Create Account &amp; Continue</span>
              )}
            </button>
          </form>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
