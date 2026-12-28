"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Laptop,
  Loader2,
  Phone,
  Shield,
  ShieldCheck,
  User,
} from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { ChangePasswordCard } from "@/components/profile/change-password-card";
import { updateStaffProfileSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";
import type { RoleName } from "@/lib/auth/permissions";

interface StaffProfilePayload {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: RoleName;
    status: "active" | "suspended";
    mfaEnabled: boolean;
    createdAt: string;
  };
  permissions: string[];
  summary: {
    station: string;
    shiftPolicy: string;
    escalationContacts?: { label: string; name: string; phone: string }[];
    metrics: { label: string; value: string }[];
    recentActions: { id: string; action: string; summary: string; createdAt: string }[];
  };
  sessions: {
    id: string;
    device: string;
    lastSeenAt: string;
    current: boolean;
    ttlLabel: string;
  }[];
}

const ROLE_LABELS: Record<RoleName, string> = {
  student: "Resident",
  porter: "Front Desk Porter",
  manager: "Hostel Manager",
  owner: "Executive Owner",
  laundry_staff: "Laundry Desk Staff",
  super_admin: "Super Administrator",
};

export function StaffProfileClient({
  initialRole,
  initialName,
}: {
  initialRole: RoleName;
  initialName: string;
}) {
  const [data, setData] = useState<StaffProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: initialName, phone: "", mfaEnabled: true });
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch("/api/v1/profile");
        if (!res.ok) {
          setLoadError("Unable to load your staff profile.");
          return;
        }
        const json = await res.json().catch(() => null);
        const payload = json?.data as StaffProfilePayload | undefined;
        if (!payload?.user) {
          setLoadError("Unable to load your staff profile.");
          return;
        }
        setData({
          ...payload,
          permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
          summary: {
            station: payload.summary?.station ?? "",
            shiftPolicy: payload.summary?.shiftPolicy ?? "8-hour staff session",
            escalationContacts: Array.isArray(payload.summary?.escalationContacts)
              ? payload.summary.escalationContacts
              : undefined,
            metrics: Array.isArray(payload.summary?.metrics) ? payload.summary.metrics : [],
            recentActions: Array.isArray(payload.summary?.recentActions)
              ? payload.summary.recentActions
              : [],
          },
          sessions: Array.isArray(payload.sessions) ? payload.sessions : [],
        });
        setForm({
          name: payload.user.name ?? initialName,
          phone: payload.user.phone ?? "",
          mfaEnabled: Boolean(payload.user.mfaEnabled),
        });
      } catch {
        setLoadError("Connection lost while loading your profile.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [initialName]);

  function validateField(key: "name" | "phone", next = form) {
    const parsed = updateStaffProfileSchema.safeParse(next);
    const errs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    setFieldErrors((prev) => ({ ...prev, [key]: errs[key]?.[0] }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveMsg(null);
    const parsed = updateStaffProfileSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({ name: errs.name?.[0], phone: errs.phone?.[0] });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          setFieldErrors({
            name: json.errors.name?.[0],
            phone: json.errors.phone?.[0],
          });
        }
        setSaveMsg({ type: "err", text: json.detail ?? "Could not update profile." });
        return;
      }
      setData((prev) => (prev ? { ...prev, user: json.data } : prev));
      setFieldErrors({});
      setSaveMsg({ type: "ok", text: "Staff profile updated." });
    } catch {
      setSaveMsg({ type: "err", text: "Connection lost. Changes were not saved." });
    } finally {
      setSaving(false);
    }
  }

  const role = data?.user.role ?? initialRole;

  return (
    <AppShell role={role} userName={data?.user.name ?? initialName}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              {ROLE_LABELS[role]}
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Staff Profile &amp; Security
            </h1>
            {data?.summary.station && (
              <p className="mt-1 text-sm text-[#4B5955]">{data.summary.station}</p>
            )}
          </div>
          <Link
            href="/privacy"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Act 843 Privacy Notice</span>
          </Link>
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
          <>
            {/* Role Operational / Governance Metrics */}
            {data && (data.summary?.metrics ?? []).length > 0 && (
              <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
                {(data.summary?.metrics ?? []).map((m) => (
                  <div
                    key={m.label}
                    className="rounded-[12px] border border-[#DFD6C5] bg-white p-4"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5955]">
                      {m.label}
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 space-y-6">
                {/* Staff Identity & Contact Form */}
                <form
                  onSubmit={handleSave}
                  noValidate
                  className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>Account Details</span>
                    </h2>
                    {data && (
                      <div className="flex items-center gap-2">
                        <StatusChip
                          label={data.user.status === "active" ? "Active" : "Suspended"}
                          tone={data.user.status === "active" ? "moss" : "brick"}
                        />
                        <span className="font-mono text-[11px] text-[#4B5955]">
                          {data.user.id}
                        </span>
                      </div>
                    )}
                  </div>

                  {saveMsg && (
                    <div
                      role={saveMsg.type === "err" ? "alert" : "status"}
                      className={`rounded-[10px] border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                        saveMsg.type === "ok"
                          ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
                          : "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323]"
                      }`}
                    >
                      {saveMsg.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      <span>{saveMsg.text}</span>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="sName" className="block text-sm font-medium mb-1.5">
                        Full name
                      </label>
                      <input
                        id="sName"
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? "sName-err" : undefined}
                        value={form.name}
                        onChange={(e) => {
                          const next = { ...form, name: e.target.value };
                          setForm(next);
                          if (fieldErrors.name) validateField("name", next);
                        }}
                        onBlur={() => validateField("name")}
                        className={fieldInputClass(Boolean(fieldErrors.name))}
                      />
                      <FieldError id="sName-err" message={fieldErrors.name} />
                    </div>

                    <div>
                      <label htmlFor="sPhone" className="block text-sm font-medium mb-1.5">
                        Work Ghana mobile
                      </label>
                      <input
                        id="sPhone"
                        type="tel"
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={fieldErrors.phone ? "sPhone-err" : undefined}
                        value={form.phone}
                        onChange={(e) => {
                          const next = { ...form, phone: e.target.value };
                          setForm(next);
                          if (fieldErrors.phone) validateField("phone", next);
                        }}
                        onBlur={() => validateField("phone")}
                        className={fieldInputClass(Boolean(fieldErrors.phone))}
                      />
                      <FieldError id="sPhone-err" message={fieldErrors.phone} />
                    </div>

                    <div>
                      <label htmlFor="sEmail" className="block text-sm font-medium mb-1.5">
                        Work email
                      </label>
                      <input
                        id="sEmail"
                        type="email"
                        readOnly
                        value={data?.user.email ?? ""}
                        className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-sm text-[#4B5955]"
                      />
                    </div>

                    <div>
                      <label htmlFor="sRole" className="block text-sm font-medium mb-1.5">
                        Assigned role
                      </label>
                      <input
                        id="sRole"
                        readOnly
                        value={ROLE_LABELS[role]}
                        className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-sm text-[#4B5955]"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-3 rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.mfaEnabled}
                      onChange={(e) => setForm({ ...form, mfaEnabled: e.target.checked })}
                      className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
                    />
                    <span className="text-xs leading-relaxed">
                      <span className="block font-semibold text-[#1B2321]">
                        Two-Factor Authentication (MFA)
                      </span>
                      <span className="text-[#4B5955]">
                        Require verification code on new staff devices. Recommended for all management and finance accounts.
                      </span>
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Save Profile</span>
                  </button>
                </form>

                <ChangePasswordCard />
              </div>

              <div className="lg:col-span-5 space-y-5">
                {/* Role Governance & Authority Scope */}
                {data && (
                  <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
                    <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Authority &amp; Guardrails</span>
                    </h2>
                    <p className="rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 py-2 text-xs text-[#1B2321]">
                      {data.summary?.shiftPolicy || "8-hour staff session"}
                    </p>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5955] mb-2">
                        Active RBAC Permissions ({(data.permissions ?? []).length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(data.permissions ?? []).slice(0, 12).map((p) => (
                          <span
                            key={p}
                            className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0E4A46]"
                          >
                            {p}
                          </span>
                        ))}
                        {(data.permissions ?? []).length > 12 && (
                          <span className="rounded-full bg-[#0E4A46]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0E4A46]">
                            +{(data.permissions ?? []).length - 12} more
                          </span>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* Porter Escalation Contacts */}
                {data?.summary.escalationContacts && (
                  <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
                    <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      <span>Desk Escalation Contacts</span>
                    </h2>
                    <ul className="divide-y divide-[#F2ECE0] text-xs">
                      {data.summary.escalationContacts.map((c) => (
                        <li key={c.label} className="py-2 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#1B2321]">{c.label}</p>
                            <p className="text-[#4B5955]">{c.name}</p>
                          </div>
                          <a
                            href={`tel:${c.phone}`}
                            className="font-mono font-semibold text-[#0E4A46] hover:underline"
                          >
                            {c.phone}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Recent Audited Activity */}
                <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
                  <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                    <span>Your Recent Audited Actions</span>
                  </h2>
                  {data && (data.summary?.recentActions ?? []).length > 0 ? (
                    <ul className="divide-y divide-[#F2ECE0] text-xs">
                      {(data.summary?.recentActions ?? []).map((a) => (
                        <li key={a.id} className="py-2 space-y-0.5">
                          <p className="font-semibold text-[#1B2321]">{a.summary}</p>
                          <p className="text-[11px] text-[#4B5955]">
                            <span className="font-mono">{a.action}</span> ·{" "}
                            {formatAccraDateTime(a.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#4B5955]">No audited actions recorded yet in this session.</p>
                  )}
                </section>

                {/* Active Sessions */}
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
                          {s.ttlLabel} · {formatAccraDateTime(s.lastSeenAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
