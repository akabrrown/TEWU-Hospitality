"use client";

import { useEffect, useState } from "react";
import { Bell, Check, Megaphone } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: string;
  publishedAt: string;
}

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  readAt?: string;
  createdAt: string;
}

interface Prefs {
  email: boolean;
  sms: boolean;
  inApp: boolean;
}

export default function StudentAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [prefs, setPrefs] = useState<Prefs>({ email: true, sms: true, inApp: true });
  const [savedNotice, setSavedNotice] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/v1/student/announcements");
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) return;
      setAnnouncements(Array.isArray(json.data.announcements) ? json.data.announcements : []);
      setNotifications(Array.isArray(json.data.notifications) ? json.data.notifications : []);
      if (json.data.prefs && typeof json.data.prefs === "object") {
        setPrefs({
          email: Boolean(json.data.prefs.email),
          sms: Boolean(json.data.prefs.sms),
          inApp: Boolean(json.data.prefs.inApp),
        });
      }
    } catch {
      // Keep existing UI state; avoid crashing the page on transient fetch errors.
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markRead(id: string) {
    await fetch("/api/v1/student/announcements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id }),
    });
    await load();
  }

  async function togglePref(key: keyof Prefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setSavedNotice(false);
    const res = await fetch("/api/v1/student/announcements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefs: next }),
    });
    if (res.ok) setSavedNotice(true);
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <AppShell role="student" userName="Resident">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              Residence Updates
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Announcements &amp; Notifications
            </h1>
          </div>
          {unreadCount > 0 && (
            <StatusChip label={`${unreadCount} unread`} tone="amber" icon="alert" />
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Hostel Announcements */}
          <section className="lg:col-span-7 space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <span>Hostel Announcements</span>
            </h2>
            {announcements.map((a) => (
              <article
                key={a.id}
                className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#E4F0EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E4A46]">
                    {a.audience}
                  </span>
                  <span className="text-[11px] text-[#4B5955] tabular-nums">
                    {formatAccraDateTime(a.publishedAt)}
                  </span>
                </div>
                <h3 className="font-heading text-base font-bold text-[#1B2321]">{a.title}</h3>
                <p className="text-sm text-[#4B5955] leading-relaxed">{a.body}</p>
              </article>
            ))}
          </section>

          {/* Right: Personal Notifications & Channel Preferences */}
          <div className="lg:col-span-5 space-y-5">
            <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>Your Notifications</span>
              </h2>
              {notifications.length === 0 ? (
                <p className="text-xs text-[#4B5955]">All caught up.</p>
              ) : (
                <ul className="divide-y divide-[#F2ECE0]">
                  {notifications.map((n) => (
                    <li key={n.id} className="py-3 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs font-bold ${n.readAt ? "text-[#4B5955]" : "text-[#1B2321]"}`}>
                          {n.title}
                        </p>
                        {!n.readAt && (
                          <button
                            type="button"
                            onClick={() => markRead(n.id)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#0E4A46] hover:bg-[#0E4A46] hover:text-white"
                          >
                            <Check className="h-3 w-3" />
                            <span>Mark read</span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[#4B5955]">{n.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-bold text-[#0E4A46]">
                  Alert Channels
                </h2>
                {savedNotice && (
                  <span className="text-[11px] font-semibold text-[#2F7D4F]">Saved</span>
                )}
              </div>
              {[
                { key: "inApp" as const, label: "In-app alerts (approvals & laundry)" },
                { key: "sms" as const, label: "Ghana SMS alerts (receipts & due dates)" },
                { key: "email" as const, label: "Email updates & receipt copies" },
              ].map((ch) => (
                <label
                  key={ch.key}
                  className="flex items-center justify-between gap-3 text-xs text-[#1B2321] cursor-pointer py-1"
                >
                  <span>{ch.label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[ch.key]}
                    onChange={() => togglePref(ch.key)}
                    className="h-4 w-4 accent-[#0E4A46]"
                  />
                </label>
              ))}
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
