"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { contactInquirySchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";

type ContactFormState = {
  fullName: string;
  email: string;
  phone: string;
  topic: "Book a Residence Tour" | "Room Availability" | "Payments & Billing" | "General Inquiry";
  message: string;
};

type ContactErrors = Partial<Record<keyof ContactFormState, string>>;

export function ContactForm() {
  const [form, setForm] = useState<ContactFormState>({
    fullName: "",
    email: "",
    phone: "",
    topic: "Book a Residence Tour",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<ContactErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validateField(key: keyof ContactFormState, nextState = form) {
    const parsed = contactInquirySchema.safeParse(nextState);
    const errs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    setFieldErrors((prev) => ({ ...prev, [key]: errs[key]?.[0] }));
  }

  function update<K extends keyof ContactFormState>(key: K, val: ContactFormState[K]) {
    const next = { ...form, [key]: val };
    setForm(next);
    if (fieldErrors[key]) validateField(key, next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = contactInquirySchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        fullName: errs.fullName?.[0],
        email: errs.email?.[0],
        phone: errs.phone?.[0],
        topic: errs.topic?.[0],
        message: errs.message?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          const mapped: ContactErrors = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v[0]) mapped[k as keyof ContactFormState] = v[0];
          }
          setFieldErrors(mapped);
        }
        setError(json.detail ?? "Could not send message. Check highlighted fields.");
        return;
      }
      setSubmittedRef(json.data.referenceId);
      setForm({
        fullName: "",
        email: "",
        phone: "",
        topic: "Book a Residence Tour",
        message: "",
      });
      setFieldErrors({});
    } catch {
      setError("Connection lost. Check your internet and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRef) {
    return (
      <div className="rounded-[14px] border border-[#B9DFC8] bg-[#E6F3EB] p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#1E5936]">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-heading text-lg font-bold">Message received</h2>
        </div>
        <p className="text-sm text-[#1E5936]">
          Reference <strong className="font-mono">{submittedRef}</strong>. Our front desk on Kinshasha Avenue will reply shortly.
        </p>
        <button
          type="button"
          onClick={() => setSubmittedRef(null)}
          className="inline-flex min-h-[40px] items-center rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 sm:p-8 space-y-4"
    >
      <div>
        <h2 className="font-heading text-xl font-bold text-[#0E4A46]">
          Send a message or book a tour
        </h2>
        <p className="mt-1 text-xs text-[#4B5955]">
          Our admissions desk responds within one business day.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-2.5 text-sm text-[#8B2323]">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cName" className="block text-sm font-medium mb-1.5">Full name</label>
          <input
            id="cName"
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? "cName-err" : undefined}
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            onBlur={() => validateField("fullName")}
            placeholder="Ama Asante"
            className={fieldInputClass(Boolean(fieldErrors.fullName))}
          />
          <FieldError id="cName-err" message={fieldErrors.fullName} />
        </div>

        <div>
          <label htmlFor="cPhone" className="block text-sm font-medium mb-1.5">Ghana phone</label>
          <input
            id="cPhone"
            type="tel"
            inputMode="tel"
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? "cPhone-err" : undefined}
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            onBlur={() => validateField("phone")}
            placeholder="0241234567"
            className={fieldInputClass(Boolean(fieldErrors.phone))}
          />
          <FieldError id="cPhone-err" message={fieldErrors.phone} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cEmail" className="block text-sm font-medium mb-1.5">Email address</label>
          <input
            id="cEmail"
            type="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "cEmail-err" : undefined}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            onBlur={() => validateField("email")}
            placeholder="you@example.com"
            className={fieldInputClass(Boolean(fieldErrors.email))}
          />
          <FieldError id="cEmail-err" message={fieldErrors.email} />
        </div>

        <div>
          <label htmlFor="cTopic" className="block text-sm font-medium mb-1.5">Topic</label>
          <select
            id="cTopic"
            value={form.topic}
            onChange={(e) => update("topic", e.target.value as ContactFormState["topic"])}
            className={fieldInputClass(false)}
          >
            <option value="Book a Residence Tour">Book a Residence Tour</option>
            <option value="Room Availability">Room Availability</option>
            <option value="Payments & Billing">Payments &amp; Billing</option>
            <option value="General Inquiry">General Inquiry</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="cMsg" className="block text-sm font-medium mb-1.5">Message</label>
        <textarea
          id="cMsg"
          rows={4}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? "cMsg-err" : undefined}
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
          onBlur={() => validateField("message")}
          placeholder="Tell us your preferred tour day or room category question…"
          className={fieldInputClass(Boolean(fieldErrors.message), "min-h-[110px] py-3")}
        />
        <FieldError id="cMsg-err" message={fieldErrors.message} />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-7 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Sending…</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send message</span>
          </>
        )}
      </button>
    </form>
  );
}
