"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2, Smartphone } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes.buffer;
}

type PushState =
  | "checking"
  | "unconfigured"
  | "unsupported"
  | "ios_needs_install"
  | "denied"
  | "subscribed"
  | "ready";

export function PushOptInCard({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<PushState>("checking");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      if (typeof window === "undefined") return;

      const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
      const isStandalone =
        window.matchMedia?.("(display-mode: standalone)").matches ||
        Boolean((window.navigator as { standalone?: boolean }).standalone);

      if (isIos && !isStandalone) {
        if (active) setState("ios_needs_install");
        return;
      }

      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (active) setState("unsupported");
        return;
      }

      try {
        const res = await fetch("/api/v1/push/vapid-key");
        const json = await res.json().catch(() => null);
        const key = json?.data?.configured ? (json.data.publicKey as string | null) : null;
        if (!key) {
          if (active) setState("unconfigured");
          return;
        }
        if (active) setPublicKey(key);

        if (Notification.permission === "denied") {
          if (active) setState("denied");
          return;
        }

        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const existing = reg ? await reg.pushManager.getSubscription() : null;
        if (active) setState(existing ? "subscribed" : "ready");
      } catch {
        if (active) setState("unconfigured");
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function enablePush() {
    if (!publicKey) return;
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "ready");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      const res = await fetch("/api/v1/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.detail ?? "Could not save notification preference.");
        return;
      }
      setState("subscribed");
    } catch {
      setError("Could not enable notifications on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function disablePush() {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await fetch("/api/v1/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setState("ready");
    } catch {
      setError("Could not turn off notifications right now.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking" || state === "unconfigured" || state === "unsupported") {
    return null;
  }

  return (
    <section
      className={`rounded-[14px] border border-[#DFD6C5] bg-white ${
        compact ? "p-4" : "p-5"
      } space-y-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF4F2] text-[#0E4A46]">
            {state === "ios_needs_install" ? (
              <Smartphone className="h-4 w-4" aria-hidden="true" />
            ) : state === "subscribed" ? (
              <Bell className="h-4 w-4" aria-hidden="true" />
            ) : (
              <BellOff className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-heading text-sm font-bold text-[#1B2321]">
              {state === "subscribed"
                ? "Instant alerts are enabled"
                : state === "ios_needs_install"
                  ? "Get alerts on iPhone"
                  : state === "denied"
                    ? "Notifications blocked in browser"
                    : "Get instant quote & room alerts"}
            </p>
            <p className="text-xs text-[#4B5955] leading-relaxed">
              {state === "subscribed"
                ? "We will alert this device when your quote, payment confirmation, or room assignment is ready."
                : state === "ios_needs_install"
                  ? "On iPhone, tap Share → Add to Home Screen, then open TEWU from your home screen to enable push alerts."
                  : state === "denied"
                    ? "Allow notifications for this site in your browser settings to receive instant updates."
                    : "Get notified the moment management sends your quote, confirms payment, or assigns your room."}
            </p>
          </div>
        </div>

        {state === "ready" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void enablePush()}
            className="min-h-[40px] shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Enable Alerts</span>
          </button>
        )}

        {state === "subscribed" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void disablePush()}
            className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-4 text-xs font-semibold text-[#4B5955] hover:border-[#A32D2D] hover:text-[#8B2323] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Turn off</span>
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#8B2323]">
          {error}
        </p>
      )}
    </section>
  );
}
