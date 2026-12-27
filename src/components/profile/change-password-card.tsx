"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { changePasswordSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";

type PwdForm = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type PwdErrors = Partial<Record<keyof PwdForm, string>>;

export function ChangePasswordCard() {
  const [form, setForm] = useState<PwdForm>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<PwdErrors>({});
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function validateField(key: keyof PwdForm, next = form) {
    const parsed = changePasswordSchema.safeParse(next);
    const errs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    setErrors((prev) => ({ ...prev, [key]: errs[key]?.[0] }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const parsed = changePasswordSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setErrors({
        currentPassword: errs.currentPassword?.[0],
        newPassword: errs.newPassword?.[0],
        confirmPassword: errs.confirmPassword?.[0],
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          const mapped: PwdErrors = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v[0]) mapped[k as keyof PwdForm] = v[0];
          }
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
        setStatusMsg({ type: "err", text: json.detail ?? "Could not update password." });
        return;
      }
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setErrors({});
      setStatusMsg({ type: "ok", text: "Password updated and recorded in your security log." });
    } catch {
      setStatusMsg({ type: "err", text: "Connection lost. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
    >
      <div>
        <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>Change Password</span>
        </h2>
        <p className="mt-0.5 text-xs text-[#4B5955]">
          Use at least 8 characters with an uppercase letter and a number.
        </p>
      </div>

      {statusMsg && (
        <div
          role={statusMsg.type === "err" ? "alert" : "status"}
          className={`rounded-[10px] border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === "ok"
              ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
              : "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323]"
          }`}
        >
          {statusMsg.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div>
        <label htmlFor="pwd-current" className="block text-sm font-medium mb-1.5">
          Current password
        </label>
        <div className="relative">
          <input
            id="pwd-current"
            type={showCurrent ? "text" : "password"}
            autoComplete="current-password"
            aria-invalid={Boolean(errors.currentPassword)}
            aria-describedby={errors.currentPassword ? "pwd-current-err" : undefined}
            value={form.currentPassword}
            onChange={(e) => {
              const next = { ...form, currentPassword: e.target.value };
              setForm(next);
              if (errors.currentPassword) validateField("currentPassword", next);
            }}
            onBlur={() => validateField("currentPassword")}
            className={fieldInputClass(Boolean(errors.currentPassword), "pr-11")}
          />
          <button
            type="button"
            aria-label={showCurrent ? "Hide current password" : "Show current password"}
            onClick={() => setShowCurrent((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-[8px] text-[#4B5955] hover:bg-[#F2ECE0]"
          >
            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <FieldError id="pwd-current-err" message={errors.currentPassword} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pwd-new" className="block text-sm font-medium mb-1.5">
            New password
          </label>
          <div className="relative">
            <input
              id="pwd-new"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              aria-invalid={Boolean(errors.newPassword)}
              aria-describedby={errors.newPassword ? "pwd-new-err" : undefined}
              value={form.newPassword}
              onChange={(e) => {
                const next = { ...form, newPassword: e.target.value };
                setForm(next);
                if (errors.newPassword) validateField("newPassword", next);
              }}
              onBlur={() => validateField("newPassword")}
              className={fieldInputClass(Boolean(errors.newPassword), "pr-11")}
            />
            <button
              type="button"
              aria-label={showNew ? "Hide new password" : "Show new password"}
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-[8px] text-[#4B5955] hover:bg-[#F2ECE0]"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <FieldError id="pwd-new-err" message={errors.newPassword} />
        </div>

        <div>
          <label htmlFor="pwd-confirm" className="block text-sm font-medium mb-1.5">
            Confirm new password
          </label>
          <input
            id="pwd-confirm"
            type={showNew ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "pwd-confirm-err" : undefined}
            value={form.confirmPassword}
            onChange={(e) => {
              const next = { ...form, confirmPassword: e.target.value };
              setForm(next);
              if (errors.confirmPassword) validateField("confirmPassword", next);
            }}
            onBlur={() => validateField("confirmPassword")}
            className={fieldInputClass(Boolean(errors.confirmPassword))}
          />
          <FieldError id="pwd-confirm-err" message={errors.confirmPassword} />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#0E4A46] bg-white px-6 text-sm font-semibold text-[#0E4A46] hover:bg-[#0E4A46] hover:text-white transition-colors disabled:opacity-60"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>Update Password</span>
      </button>
    </form>
  );
}
