import fs from "node:fs";
import path from "node:path";
import { getLocalStorePath } from "@/lib/runtime/env";

export interface SerializedLocalStore {
  version: number;
  savedAt: string;
  seq: number;
  users: unknown[];
  students: unknown[];
  rooms: unknown[];
  beds: unknown[];
  bookings: unknown[];
  allocations: unknown[];
  invoices: unknown[];
  payments: unknown[];
  receipts: unknown[];
  refunds: unknown[];
  expenses: unknown[];
  laundryRequests: unknown[];
  maintenanceRequests: unknown[];
  visitors: unknown[];
  visitorPasses: unknown[];
  inspections: unknown[];
  incidents: unknown[];
  consents: unknown[];
  dataRequests: unknown[];
  documents: unknown[];
  announcements: unknown[];
  notifications: unknown[];
  notificationPrefs: [string, unknown][];
  complaints: unknown[];
  auditLogs: unknown[];
  categoryPriceOverrides: [string, number][];
  settings: unknown;
}

export function loadLocalStoreSnapshot(): SerializedLocalStore | null {
  try {
    const filePath = getLocalStorePath();
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as SerializedLocalStore;
    if (!parsed || typeof parsed !== "object" || parsed.version !== 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalStoreSnapshot(snapshot: SerializedLocalStore): void {
  // Never write local mock snapshots during Vitest unit runs unless explicitly pointed to a temp file
  if (process.env.VITEST && !process.env.TEWU_LOCAL_STORE_PATH) return;
  try {
    const filePath = getLocalStorePath();
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch {
    // Non-fatal in read-only edge/sandbox contexts
  }
}
