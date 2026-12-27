import fs from "node:fs";

export type DataMode = "live" | "local";

const LOCAL_HOST_PATTERNS = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "[::1]",
];

export function isLocalHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const clean = host.toLowerCase().trim().split(":")[0] ?? "";
  return LOCAL_HOST_PATTERNS.includes(clean) || clean.endsWith(".localhost");
}

/**
 * Resolves whether the app runs against live Supabase PostgreSQL ("live")
 * or the isolated local development JSON store ("local").
 *
 * Rules:
 * - Explicit TEWU_DATA_MODE ("live" | "local") wins.
 * - Hosted Vercel (VERCEL === "1") is ALWAYS "live".
 * - Production builds (NODE_ENV === "production") default to "live".
 * - Local dev / Vitest default to "local" (never touches live Supabase!).
 */
export function getDataMode(host?: string | null): DataMode {
  const explicit = process.env.TEWU_DATA_MODE?.toLowerCase().trim();
  if (explicit === "live" || explicit === "local") {
    return explicit;
  }
  if (process.env.VERCEL === "1") {
    return "live";
  }
  if (host && isLocalHost(host) && process.env.NODE_ENV !== "production") {
    return "local";
  }
  if (process.env.NODE_ENV === "production") {
    return "live";
  }
  return "local";
}

export function isLiveMode(host?: string | null): boolean {
  return getDataMode(host) === "live";
}

/**
 * Controls unfinished student modules ("Laundry" and "Pay & Receipts"):
 * - Shown on localhost / local dev so they can be tested.
 * - Hidden on hosted / Vercel production unless explicitly enabled via
 *   ENABLE_WIP_STUDENT_MODULES="true".
 */
export function areWipStudentModulesEnabled(host?: string | null): boolean {
  if (process.env.ENABLE_WIP_STUDENT_MODULES === "true") return true;
  if (process.env.ENABLE_WIP_STUDENT_MODULES === "false") return false;
  if (process.env.VERCEL === "1") return false;
  if (host) return isLocalHost(host);
  return process.env.NODE_ENV !== "production";
}

/**
 * Demo quick-login buttons and seeded mock accounts are strictly localhost-only.
 */
export function areDemoAccountsEnabled(host?: string | null): boolean {
  if (process.env.VERCEL === "1") return false;
  if (process.env.ENABLE_DEMO_ACCOUNTS === "false") return false;
  if (host) return isLocalHost(host);
  return getDataMode(host) === "local";
}

export function getLocalStorePath(): string {
  return process.env.TEWU_LOCAL_STORE_PATH || `${process.cwd()}/.local-data/tewu-dev-store.json`;
}

export function hasLocalStoreDir(dir: string): boolean {
  try {
    return fs.existsSync(dir);
  } catch {
    return false;
  }
}
