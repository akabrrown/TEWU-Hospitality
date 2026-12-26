"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Search, ShieldOff, UserCheck, UserPlus } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createStaffUserSchema } from "@/lib/domain/schemas";
import type { RoleName } from "@/lib/auth/permissions";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: RoleName;
  status: "active" | "suspended";
  mfaEnabled: boolean;
  createdAt: string;
}

type StaffRole = Exclude<RoleName, "student">;

const ROLE_FILTERS: { key: "all" | RoleName; label: string }[] = [
  { key: "all", label: "All Roles" },
  { key: "student", label: "Students" },
  { key: "porter", label: "Porters" },
  { key: "manager", label: "Managers" },
  { key: "owner", label: "Owners" },
  { key: "laundry_staff", label: "Laundry" },
  { key: "super_admin", label: "Super Admin" },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | RoleName>("all");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "porter" as StaffRole,
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  async function load() {
    try {
      const res = await fetch("/api/v1/admin/users", { credentials: "same-origin" });
      if (res.ok) {
        const json = await res.json();
        setUsers(json.data.users ?? []);
        setCurrentUserId(json.data.currentUserId ?? "");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = createStaffUserSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: errs.name?.[0],
        email: errs.email?.[0],
        phone: errs.phone?.[0],
        password: errs.password?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not create staff account.");
        return;
      }
      setFeedback(`Provisioned ${parsed.data.role.replace("_", " ")} account for ${parsed.data.name}.`);
      setForm({ name: "", email: "", phone: "", role: "porter", password: "" });
      setFieldErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(user: AdminUser) {
    setBusyId(user.id);
    setError(null);
    setFeedback(null);
    const nextStatus = user.status === "active" ? "suspended" : "active";
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not update user status.");
        return;
      }
      setFeedback(`${user.name} is now ${nextStatus}.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  return (
    <AppShell role="super_admin" userName="System Admin">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Identity &amp; RBAC · 6 Strict Roles
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            Users &amp; Staff Provisioning
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Create staff accounts, inspect role assignments, and suspend or reactivate accounts with full audit logging.
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[12px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-3 text-xs font-medium text-[#1E5936]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
          >
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Provision Staff Form */}
          <form
            onSubmit={handleCreate}
            noValidate
            className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
              <span>Provision New Staff Account</span>
            </h2>

            <div>
              <label htmlFor="sName" className="block text-xs font-semibold mb-1">
                Full name
              </label>
              <input
                id="sName"
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                }}
                placeholder="e.g. Daniel Ofori"
                className={fieldInputClass(Boolean(fieldErrors.name))}
              />
              <FieldError id="sName-err" message={fieldErrors.name} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sEmail" className="block text-xs font-semibold mb-1">
                  Work email
                </label>
                <input
                  id="sEmail"
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, email: e.target.value }));
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="porter2@tewuhospitality.gh"
                  className={fieldInputClass(Boolean(fieldErrors.email))}
                />
                <FieldError id="sEmail-err" message={fieldErrors.email} />
              </div>
              <div>
                <label htmlFor="sPhone" className="block text-xs font-semibold mb-1">
                  Phone (Ghana)
                </label>
                <input
                  id="sPhone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, phone: e.target.value }));
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="0244100099"
                  className={fieldInputClass(Boolean(fieldErrors.phone))}
                />
                <FieldError id="sPhone-err" message={fieldErrors.phone} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sRole" className="block text-xs font-semibold mb-1">
                  RBAC role
                </label>
                <select
                  id="sRole"
                  value={form.role}
                  onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as StaffRole }))}
                  className={fieldInputClass(false)}
                >
                  <option value="porter">Porter</option>
                  <option value="manager">Hostel Manager</option>
                  <option value="owner">Hostel Owner</option>
                  <option value="laundry_staff">Laundry Staff</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <div>
                <label htmlFor="sPwd" className="block text-xs font-semibold mb-1">
                  Temporary password
                </label>
                <input
                  id="sPwd"
                  type="password"
                  value={form.password}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, password: e.target.value }));
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Min 8 chars"
                  className={fieldInputClass(Boolean(fieldErrors.password))}
                />
                <FieldError id="sPwd-err" message={fieldErrors.password} />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Create Staff Account</span>
            </button>
          </form>

          {/* Directory */}
          <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
            <div className="space-y-3">
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5955]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, or phone…"
                  className="w-full min-h-[42px] rounded-full border border-[#DFD6C5] bg-[#FAF6EF] pl-10 pr-4 text-xs outline-none focus:border-[#0E4A46]"
                />
              </div>

              <div className="-mx-5 px-5 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
                <div className="inline-flex items-center gap-1 rounded-full border border-[#DFD6C5] bg-[#F2ECE0]/80 p-1 whitespace-nowrap">
                  {ROLE_FILTERS.map((rf) => (
                    <button
                      key={rf.key}
                      type="button"
                      onClick={() => setRoleFilter(rf.key)}
                      className={`min-h-[34px] shrink-0 rounded-full px-3 text-xs font-semibold transition-colors ${
                        roleFilter === rf.key ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                      }`}
                    >
                      {rf.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="h-32 animate-pulse rounded-[12px] bg-[#F2ECE0]" />
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {filtered.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <li
                      key={u.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#1B2321] truncate">{u.name}</p>
                          <StatusChip
                            label={u.role.replace("_", " ")}
                            tone={u.role === "super_admin" ? "teal" : "neutral"}
                            icon="check"
                          />
                          <StatusChip
                            label={u.status}
                            tone={u.status === "active" ? "moss" : "brick"}
                            icon={u.status === "active" ? "check" : "x"}
                          />
                        </div>
                        <p className="text-xs text-[#4B5955] break-all sm:break-normal">
                          {u.email} · {u.phone}
                        </p>
                      </div>

                      {!isSelf && (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void toggleStatus(u)}
                          className={`w-full sm:w-auto shrink-0 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                            u.status === "active"
                              ? "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323] hover:bg-[#F5D6D6]"
                              : "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
                          }`}
                        >
                          {u.status === "active" ? (
                            <>
                              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reactivate</span>
                            </>
                          )}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
