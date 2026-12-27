"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Bell,
  CheckCircle2,
  FileCheck2,
  Laptop,
  Loader2,
  Shield,
  ShieldAlert,
  User,
} from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { ChangePasswordCard } from "@/components/profile/change-password-card";
import { updateProfileSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface ProfileResponse {
  userId: string;
  email: string;
  phone: string;
  status: "active" | "suspended";
  mfaEnabled: boolean;
  createdAt: string;
  student: {
    fullName: string;
    gender: "male" | "female";
    institutionName: string;
    programme: string;
    level: string;
    studentNumber: string;
    dateOfBirth: string;
    isMinor: boolean;
    emergencyContactName: string;
    emergencyContactPhone: string;
    nextOfKin: string;
    guardianName?: string;
    guardianPhone?: string;
    documentsVerified: boolean;
    documentsUploaded: string[];
  } | null;
  stay: {
    roomNumber: string;
    bedNumber: string;
    floor: string;
    status: string;
    semester: string;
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
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({
    phone: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    nextOfKin: "",
  });
  const [fieldErrors, setFieldErrors] = useState<ProfileErrors>({});
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch("/api/v1/student/profile");
        if (!res.ok) {
          setLoadError("Unable to load your profile details right now.");
          return;
        }
        const json = await res.json().catch(() => null);
        const d = json?.data as ProfileResponse | undefined;
        if (!d) {
          setLoadError("Unable to load your profile details right now.");
          return;
        }
        setData(d);
        setForm({
          phone: d.phone ?? "",
          emergencyContactName: d.student?.emergencyContactName ?? "",
          emergencyContactPhone: d.student?.emergencyContactPhone ?? "",
          nextOfKin: d.student?.nextOfKin ?? "",
        });
      } catch {
        setLoadError("Connection lost while loading your profile.");
      } finally {
        setLoading(false);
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
    setSaveError(null);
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
    try {
      const res = await fetch("/api/v1/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          const mapped: ProfileErrors = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v[0]) mapped[k as keyof ProfileErrors] = v[0];
          }
          setFieldErrors((prev) => ({ ...prev, ...mapped }));
        }
        setSaveError(json.detail ?? "Could not save profile changes.");
        return;
      }
      setSaved(true);
      setFieldErrors({});
    } catch {
      setSaveError("Connection lost. Changes were not saved.");
    } finally {
      setSaving(false);
    }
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
              Profile, Security &amp; Stay Record
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Link
              href="/student/announcements"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notifications</span>
            </Link>
            <Link
              href="/student/privacy"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Act 843 Privacy</span>
            </Link>
          </div>
        </div>

        {loadError && (
          <div role="alert" className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 h-72 animate-pulse rounded-[14px] bg-[#F2ECE0]" />
            <div className="lg:col-span-5 h-72 animate-pulse rounded-[14px] bg-[#F2ECE0]" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 space-y-6 min-w-0">
              {/* Contact & Emergency Form */}
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                    <User className="h-4 w-4" aria-hidden="true" />
                    <span>Contact &amp; Emergency Details</span>
                  </h2>
                  {data?.status && (
                    <StatusChip
                      label={data.status === "active" ? "Active" : "Suspended"}
                      tone={data.status === "active" ? "moss" : "brick"}
                    />
                  )}
                </div>

                {saved && (
                  <div role="status" className="rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-2.5 text-xs font-semibold text-[#1E5936] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Profile details updated.</span>
                  </div>
                )}

                {saveError && (
                  <div role="alert" className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-2.5 text-xs font-semibold text-[#8B2323]">
                    {saveError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 min-w-0">
                  <div>
                    <label htmlFor="pEmail" className="block text-sm font-medium mb-1.5">
                      Email address
                    </label>
                    <input
                      id="pEmail"
                      type="email"
                      readOnly
                      value={data?.email ?? ""}
                      className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-sm text-[#4B5955]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pPhone" className="block text-sm font-medium mb-1.5">
                      Ghana mobile
                    </label>
                    <input
                      id="pPhone"
                      type="tel"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? "pPhone-err" : undefined}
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
                    <label htmlFor="pKin" className="block text-sm font-medium mb-1.5">
                      Next of kin
                    </label>
                    <input
                      id="pKin"
                      aria-invalid={Boolean(fieldErrors.nextOfKin)}
                      aria-describedby={fieldErrors.nextOfKin ? "pKin-err" : undefined}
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
                    <label htmlFor="pEmName" className="block text-sm font-medium mb-1.5">
                      Emergency contact
                    </label>
                    <input
                      id="pEmName"
                      aria-invalid={Boolean(fieldErrors.emergencyContactName)}
                      aria-describedby={fieldErrors.emergencyContactName ? "pEmName-err" : undefined}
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

                  <div className="sm:col-span-2">
                    <label htmlFor="pEmPhone" className="block text-sm font-medium mb-1.5">
                      Emergency phone
                    </label>
                    <input
                      id="pEmPhone"
                      type="tel"
                      aria-invalid={Boolean(fieldErrors.emergencyContactPhone)}
                      aria-describedby={fieldErrors.emergencyContactPhone ? "pEmPhone-err" : undefined}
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
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </form>

              <ChangePasswordCard />
            </div>

            <div className="lg:col-span-5 space-y-5 min-w-0">
              {/* Academic & Verified Identity Card */}
              {data?.student && (
                <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3 text-sm overflow-hidden">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading text-sm font-bold text-[#0E4A46]">
                      Verified Identity &amp; Academic Record
                    </h2>
                    <StatusChip
                      label={data.student.documentsVerified ? "KYC Verified" : "KYC Pending"}
                      tone={data.student.documentsVerified ? "moss" : "amber"}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-[#1B2321]">{data.student.fullName}</p>
                    <p className="text-xs text-[#4B5955]">{data.student.institutionName}</p>
                    <p className="text-xs text-[#4B5955]">
                      {data.student.programme} · {data.student.level}
                    </p>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#F2ECE0] pt-3 text-xs">
                    <div>
                      <dt className="text-[#4B5955]">Student ID</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-[#0E4A46]">
                        {data.student.studentNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B5955]">Room Placement Gender</dt>
                      <dd className="mt-0.5 font-semibold text-[#1B2321] capitalize">
                        {data.student.gender}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B5955]">Date of Birth</dt>
                      <dd className="mt-0.5 font-medium text-[#1B2321] tabular-nums">
                        {data.student.dateOfBirth}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B5955]">Member Since</dt>
                      <dd className="mt-0.5 font-medium text-[#1B2321] tabular-nums">
                        {new Date(data.createdAt).toLocaleDateString("en-GB")}
                      </dd>
                    </div>
                  </dl>
                  <Link
                    href="/student/documents"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4A46] hover:underline"
                  >
                    <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manage KYC Documents ({(data.student.documentsUploaded ?? []).length})</span>
                  </Link>
                </section>
              )}

              {/* Guardian Record for Minors */}
              {data?.student && (data.student.isMinor || data.student.guardianName) && (
                <section className="rounded-[14px] border border-[#EBD2A4] bg-[#FBF1DF] p-5 space-y-2 text-xs text-[#7A4B07]">
                  <h2 className="font-heading text-sm font-bold flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    <span>Parent / Guardian on File</span>
                  </h2>
                  <p className="font-semibold text-[#1B2321]">
                    {data.student.guardianName ?? "Not provided"}
                  </p>
                  <p className="tabular-nums">{data.student.guardianPhone ?? "No phone on file"}</p>
                  {data.student.isMinor && (
                    <p className="text-[11px] opacity-90">
                      Under-18 resident safeguards active under Act 843.
                    </p>
                  )}
                </section>
              )}

              {/* Current Stay Snapshot */}
              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-2.5 text-sm overflow-hidden">
                <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
                  <BedDouble className="h-4 w-4" aria-hidden="true" />
                  <span>Current Stay</span>
                </h2>
                {data?.stay ? (
                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold text-[#1B2321]">
                      Room {data.stay.roomNumber} · Bed {data.stay.bedNumber}
                    </p>
                    <p className="text-[#4B5955]">
                      {data.stay.floor} · {data.stay.semester}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <StatusChip label={data.stay.status} tone="teal" />
                      <Link
                        href="/student/room"
                        className="font-semibold text-[#0E4A46] hover:underline"
                      >
                        View Room →
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs text-[#4B5955]">
                    <p>No bed assigned yet for the current semester.</p>
                    <Link
                      href="/student/apply"
                      className="inline-flex font-semibold text-[#0E4A46] hover:underline"
                    >
                      Go to Room Application →
                    </Link>
                  </div>
                )}
              </section>

              {/* Active Sessions */}
              <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3 overflow-hidden">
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
        )}
      </div>
    </AppShell>
  );
}
