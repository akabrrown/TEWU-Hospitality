"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Megaphone, Trash2 } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createAnnouncementSchema } from "@/lib/domain/schemas";
import { formatAccraDateTime } from "@/lib/format";

interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: string;
  publishedAt: string;
}

type Audience = "All Residents" | "Ground – 2nd Floor" | "3rd – 5th Floor" | "New Applicants";

export default function ManagerAnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState<Audience>("All Residents");
  const [body, setBody] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; body?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/v1/manager/announcements", { credentials: "same-origin" });
    if (res.ok) {
      const json = await res.json();
      setItems(json.data ?? []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = createAnnouncementSchema.safeParse({ title, audience, body });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({ title: errs.title?.[0], body: errs.body?.[0] });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/manager/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not publish announcement.");
        return;
      }
      setFeedback("Announcement published live to the Resident Portal.");
      setTitle("");
      setBody("");
      setFieldErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/v1/manager/announcements?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback("Announcement removed.");
      await load();
    }
  }

  return (
    <AppShell role="manager" userName="Kwesi Boateng">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Resident Communications
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            Announcements &amp; Residence Notices
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Publish updates immediately to residents&apos; Overview and Notices feeds.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handlePublish}
            noValidate
            className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
              <span>Publish New Notice</span>
            </h2>

            {feedback && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-3.5 py-2.5 text-xs font-medium text-[#1E5936]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-3.5 py-2.5 text-xs font-medium text-[#8B2323]"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="annTitle" className="block text-xs font-semibold mb-1">
                Notice headline
              </label>
              <input
                id="annTitle"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="e.g. Scheduled Water Tank Maintenance (Saturday 09:00)"
                className={fieldInputClass(Boolean(fieldErrors.title))}
              />
              <FieldError id="annTitle-err" message={fieldErrors.title} />
            </div>

            <div>
              <label htmlFor="annAud" className="block text-xs font-semibold mb-1">
                Audience
              </label>
              <select
                id="annAud"
                value={audience}
                onChange={(e) => setAudience(e.target.value as Audience)}
                className={fieldInputClass(false)}
              >
                <option value="All Residents">All Residents</option>
                <option value="Ground – 2nd Floor">Ground – 2nd Floor</option>
                <option value="3rd – 5th Floor">3rd – 5th Floor</option>
                <option value="New Applicants">New Applicants</option>
              </select>
            </div>

            <div>
              <label htmlFor="annBody" className="block text-xs font-semibold mb-1">
                Message
              </label>
              <textarea
                id="annBody"
                rows={4}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (fieldErrors.body) setFieldErrors((p) => ({ ...p, body: undefined }));
                }}
                placeholder="Write a clear, concise notice for residents..."
                className={`${fieldInputClass(Boolean(fieldErrors.body))} py-2.5`}
              />
              <FieldError id="annBody-err" message={fieldErrors.body} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Publish Announcement</span>
            </button>
          </form>

          <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Published Notices ({items.length})
            </h2>
            {items.length === 0 ? (
              <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                No announcements published yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {items.map((a) => (
                  <li key={a.id} className="py-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-sm font-bold text-[#1B2321]">{a.title}</p>
                        <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#0E4A46]">
                          {a.audience}
                        </span>
                      </div>
                      <p className="text-xs text-[#4B5955] leading-relaxed">{a.body}</p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums">
                        Published {formatAccraDateTime(a.publishedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${a.title}`}
                      onClick={() => void handleDelete(a.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323] hover:bg-[#F5D6D6]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
