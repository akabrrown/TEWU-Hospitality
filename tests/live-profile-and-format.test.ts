import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatAccraDate, formatAccraDateTime } from "@/lib/format";

describe("Safe date formatting (prevents client RangeError crashes)", () => {
  it("formats valid ISO dates cleanly", () => {
    expect(formatAccraDate("2026-12-28T22:55:00.000Z")).toContain("2026");
    expect(formatAccraDateTime("2026-12-28T22:55:00.000Z")).toContain("2026");
  });

  it("returns fallback dash instead of throwing on empty or invalid dates", () => {
    expect(formatAccraDate("")).toBe("—");
    expect(formatAccraDate("not-a-date")).toBe("—");
    expect(formatAccraDate(undefined)).toBe("—");
    expect(formatAccraDate(null)).toBe("—");
    expect(formatAccraDateTime("")).toBe("—");
    expect(formatAccraDateTime("not-a-date")).toBe("—");
    expect(formatAccraDateTime(undefined)).toBe("—");
    expect(formatAccraDateTime(null)).toBe("—");
  });
});

describe("Live repository vs client UI shape contracts", () => {
  const liveRepoSrc = fs.readFileSync(
    path.join(process.cwd(), "src/lib/db/live-repo.ts"),
    "utf8"
  );

  it("liveGetStaffProfile returns station, shiftPolicy, metrics, and recentActions", () => {
    const start = liveRepoSrc.indexOf("export async function liveGetStaffProfile");
    const end = liveRepoSrc.indexOf("export async function liveUpdateStaffProfile");
    const fnBody = liveRepoSrc.slice(start, end);
    expect(fnBody).toContain("station:");
    expect(fnBody).toContain("shiftPolicy:");
    expect(fnBody).toContain("recentActions:");
    expect(fnBody).toContain("metrics:");
  });

  it("liveUpdateStaffProfile persists mfaEnabled", () => {
    const start = liveRepoSrc.indexOf("export async function liveUpdateStaffProfile");
    const end = liveRepoSrc.indexOf("export async function liveGetStudentProfile");
    const fnBody = liveRepoSrc.slice(start, end);
    expect(fnBody).toContain("mfa_enabled");
  });

  it("liveListManagerStudents returns fileName on documents", () => {
    const start = liveRepoSrc.indexOf("export async function liveListManagerStudents");
    const end = liveRepoSrc.indexOf("export async function liveVerifyDocument");
    const fnBody = liveRepoSrc.slice(start, end);
    expect(fnBody).toContain("fileName:");
  });

  it("liveGetSettings returns allowMinorsWithGuardian boolean", () => {
    const start = liveRepoSrc.indexOf("export async function liveGetSettings");
    const end = liveRepoSrc.indexOf("export async function liveUpdateBookingPeriod");
    const fnBody = liveRepoSrc.slice(start, end);
    expect(fnBody).toContain("allowMinorsWithGuardian:");
  });
});
