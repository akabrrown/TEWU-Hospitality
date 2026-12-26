import fs from "node:fs";
import path from "node:path";
import { getDbPool } from "../src/lib/db/pool";
import {
  dbGetAllocationMode,
  dbGetLiveRoomSummary,
  dbSetAllocationMode,
} from "../src/lib/db/repository";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!process.env[k]) process.env[k] = v;
  }
}

async function main() {
  loadEnvLocal();
  const pool = getDbPool();
  if (!pool) throw new Error("DATABASE_URL not configured");

  try {
    // 1. Live settings round-trip + audit log
    const saved = await dbSetAllocationMode("manager_assigns", "verify-script", "super_admin");
    if (!saved) throw new Error("Failed to persist allocation_mode");
    const read1 = await dbGetAllocationMode();
    if (read1 !== "manager_assigns") throw new Error(`Expected manager_assigns, got ${read1}`);

    await dbSetAllocationMode("student_picks", "verify-script", "super_admin");
    const read2 = await dbGetAllocationMode();
    if (read2 !== "student_picks") throw new Error(`Expected student_picks, got ${read2}`);

    // 2. Live 79-room / 150-bed summary from Supabase
    const summary = await dbGetLiveRoomSummary();
    if (!summary) throw new Error("Failed to read live room summary");
    const rooms = summary.reduce((s, c) => s + c.totalRooms, 0);
    const beds = summary.reduce((s, c) => s + c.totalBeds, 0);
    if (rooms !== 79 || beds !== 150) {
      throw new Error(`Expected 79 rooms / 150 beds, got ${rooms} / ${beds}`);
    }

    // 3. Prove append-only activity_logs trigger rejects DELETE
    let immutableBlocked = false;
    try {
      await pool.query(`DELETE FROM activity_logs WHERE action = 'settings.allocation_mode_changed'`);
    } catch (err) {
      if (err instanceof Error && err.message.includes("append-only")) {
        immutableBlocked = true;
      }
    }
    if (!immutableBlocked) {
      throw new Error("activity_logs_immutable trigger did not block DELETE!");
    }

    console.log(
      JSON.stringify(
        {
          supabasePersistence: "VERIFIED",
          allocationModeRoundTrip: "VERIFIED",
          liveInventory: { categories: summary.length, rooms, beds },
          auditLogAppendOnlyTrigger: "VERIFIED",
        },
        null,
        2
      )
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Live verification failed:", err);
  process.exit(1);
});
