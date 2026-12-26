"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Laptop, Loader2, Shield, User } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { updateProfileSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { formatAccraDateTime } from "@/lib/format";

interface ProfileResponse {
  email: string;
  phone: string;
  student: {
    fullName: string;
    institutionName: string;
    programme: string;
    level: string;
    studentNumber: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    nextOfKin: string;
  } | null;
  sessions: { id: string; device: string; lastSeenAt: string; current: boolean }[];
}

type ProfileErrors = {
  phone?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  nextOfKin?: string;
};

export default function StudentProfilePage() {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [form, setForm] = useState({
    phone: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    nextOfKin: "",
  });
  const [fieldErrors, setFieldErrors] = useState<ProfileErrors>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/v1/student/profile");
      if (res.ok) {
        const json = await res.json();
        const d = json.data as ProfileResponse;
        setData(d);
        setForm({
          phone: d.phone ?? "",
          emergencyContactName: d.student?.emergencyContactName ?? "",
          emergencyContactPhone: d.student?.emergencyContactPhone ?? "",
          nextOfKin: d.student?.nextOfKin ?? "",
        });
      }
    }
    void load();
  }, []);

  function validateField(key: keyof ProfileErrors, next = form) {
    const parsed = updateProfileSchema.safeParse(next);
    const errs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    setFieldErrors((prev) => ({ ...prev, [key]: errs[key]?.[0] }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    const parsed = updateProfileSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        phone: errs.phone?.[0],
        emergencyContactName: errs.emergencyContactName?.[0],
        emergencyContactPhone: errs.emergencyContactPhone?.[0],
        nextOfKin: errs.nextOfKin?.[0],
      });
      return;
    }
    setSaving(true);
    const res = await fetch("/api/v1/student/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    if (res.ok) {
      setSaved(true);
      setFieldErrors({});
    }
    setSaving(false);
  }

  return (
    <AppShell role="student" userName={data?.student?.fullName ?? "Resident"}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              Resident Account
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Profile &amp; Active Sessions
            </h1>
          </div>
          <Link
            href="/student/privacy"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Privacy &amp; Data Rights</span>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <User className="h-4 w-4" aria-hidden="true" />
              <span>Contact &amp; Emergency Details</span>
            </h2>

            {saved && (
              <div role="status" className="rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-2.5 text-xs font-semibold text-[#1E5936] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>Profile details updated.</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pPhone" className="block text-sm font-medium mb-1.5">Ghana mobile</label>
                <input
                  id="pPhone"
                  type="tel"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  value={form.phone}
                  onChange={(e) => {
                    const next = { ...form, phone: e.target.value };
                    setForm(next);
                    if (fieldErrors.phone) validateField("phone", next);
                  }}
                  onBlur={() => validateField("phone")}
                  className={fieldInputClass(Boolean(fieldErrors.phone))}
                />
                <FieldError id="pPhone-err" message={fieldErrors.phone} />
              </div>

              <div>
                <label htmlFor="pKin" className="block text-sm font-medium mb-1.5">Next of kin</label>
                <input
                  id="pKin"
                  aria-invalid={Boolean(fieldErrors.nextOfKin)}
                  value={form.nextOfKin}
                  onChange={(e) => {
                    const next = { ...form, nextOfKin: e.target.value };
                    setForm(next);
                    if (fieldErrors.nextOfKin) validateField("nextOfKin", next);
                  }}
                  onBlur={() => validateField("nextOfKin")}
                  className={fieldInputClass(Boolean(fieldErrors.nextOfKin))}
                />
                <FieldError id="pKin-err" message={fieldErrors.nextOfKin} />
              </div>

              <div>
                <label htmlFor="pEmName" className="block text-sm font-medium mb-1.5">Emergency contact</label>
                <input
                  id="pEmName"
                  aria-invalid={Boolean(fieldErrors.emergencyContactName)}
                  value={form.emergencyContactName}
                  onChange={(e) => {
                    const next = { ...form, emergencyContactName: e.target.value };
                    setForm(next);
                    if (fieldErrors.emergencyContactName) validateField("emergencyContactName", next);
                  }}
                  onBlur={() => validateField("emergencyContactName")}
                  className={fieldInputClass(Boolean(fieldErrors.emergencyContactName))}
                />
                <FieldError id="pEmName-err" message={fieldErrors.emergencyContactName} />
              </div>

              <div>
                <label htmlFor="pEmPhone" className="block text-sm font-medium mb-1.5">Emergency phone</label>
                <input
                  id="pEmPhone"
                  type="tel"
                  aria-invalid={Boolean(fieldErrors.emergencyContactPhone)}
                  value={form.emergencyContactPhone}
                  onChange={(e) => {
                    const next = { ...form, emergencyContactPhone: e.target.value };
                    setForm(next);
                    if (fieldErrors.emergencyContactPhone) validateField("emergencyContactPhone", next);
                  }}
                  onBlur={() => validateField("emergencyContactPhone")}
                  className={fieldInputClass(Boolean(fieldErrors.emergencyContactPhone))}
                />
                <FieldError id="pEmPhone-err" message={fieldErrors.emergencyContactPhone} />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835]"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </form>

          <div className="lg:col-span-5 space-y-5">
            {data?.student && (
              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-2 text-sm">
                <h2 className="font-heading text-sm font-bold text-[#0E4A46]">Academic Record</h2>
                <p className="font-semibold text-[#1B2321]">{data.student.fullName}</p>
                <p className="text-xs text-[#4B5955]">{data.student.institutionName}</p>
                <p className="text-xs text-[#4B5955]">
                  {data.student.programme} · {data.student.level}
                </p>
                <p className="text-xs font-mono text-[#0E4A46]">ID: {data.student.studentNumber}</p>
              </section>
            )}

            <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
                <Laptop className="h-4 w-4" aria-hidden="true" />
                <span>Active Sessions</span>
              </h2>
              <ul className="divide-y divide-[#F2ECE0] text-xs">
                {(data?.sessions ?? []).map((s) => (
                  <li key={s.id} className="py-2.5 space-y-0.5">
                    <p className="font-semibold text-[#1B2321] truncate">{s.device}</p>
                    <p className="text-[#4B5955]">
                      Active now · {formatAccraDateTime(s.lastSeenAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
