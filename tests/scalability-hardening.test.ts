import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import * as sessionMod from "@/lib/auth/session";
import * as poolMod from "@/lib/db/pool";

function readSrc(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8");
}

describe("Scalability fix #1: serverless DB pool sizing", () => {
  it("exports buildPoolOptions with lean serverless defaults and statement timeout", () => {
    const buildPoolOptions = (poolMod as Record<string, unknown>).buildPoolOptions as
      | ((env: Record<string, string | undefined>) => {
          max: number;
          idleTimeoutMillis: number;
          connectionTimeoutMillis: number;
          statement_timeout: number;
        })
      | undefined;

    expect(typeof buildPoolOptions).toBe("function");
    const prodOpts = buildPoolOptions!({
      DATABASE_URL: "postgresql://user:pass@aws-0-eu-west-1.pooler.supabase.com:6543/postgres",
      VERCEL: "1",
      NODE_ENV: "production",
    });
    expect(prodOpts.max).toBe(3);
    expect(prodOpts.idleTimeoutMillis).toBe(10_000);
    expect(prodOpts.connectionTimeoutMillis).toBe(8_000);
    expect(prodOpts.statement_timeout).toBe(15_000);

    const customOpts = buildPoolOptions!({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tewu",
      DATABASE_POOL_MAX: "99",
    });
    expect(customOpts.max).toBe(20);
  });
});

describe("Scalability fix #2: non-blocking async password hashing", () => {
  it("exports hashPasswordAsync and verifyPasswordAsync cross-compatible with sync hashes", async () => {
    const hashAsync = (sessionMod as Record<string, unknown>).hashPasswordAsync as
      | ((password: string) => Promise<string>)
      | undefined;
    const verifyAsync = (sessionMod as Record<string, unknown>).verifyPasswordAsync as
      | ((password: string, storedHash: string) => Promise<boolean>)
      | undefined;

    expect(typeof hashAsync).toBe("function");
    expect(typeof verifyAsync).toBe("function");

    const syncHash = hashPassword("TewuPass!2027");
    expect(await verifyAsync!("TewuPass!2027", syncHash)).toBe(true);
    expect(await verifyAsync!("WrongPass!2027", syncHash)).toBe(false);
    expect(await verifyAsync!("anything", "malformed")).toBe(false);

    const asyncHash = await hashAsync!("AsyncTewu!2027");
    expect(verifyPassword("AsyncTewu!2027", asyncHash)).toBe(true);
    expect(await verifyAsync!("AsyncTewu!2027", asyncHash)).toBe(true);
  });

  it("uses verifyPasswordAsync / hashPasswordAsync in live auth hot paths", () => {
    const serviceSrc = readSrc("src/lib/data/service.ts");
    const liveRepoSrc = readSrc("src/lib/db/live-repo.ts");

    expect(serviceSrc).toContain("verifyPasswordAsync(");
    expect(liveRepoSrc).toContain("hashPasswordAsync(");
    expect(liveRepoSrc).toContain("verifyPasswordAsync(");
  });
});

describe("Scalability fix #4: bounded pagination on list queries", () => {
  it("applies parameterized LIMIT/OFFSET in liveListQuotes and scopes documents in liveListManagerStudents", () => {
    const liveRepoSrc = readSrc("src/lib/db/live-repo.ts");

    const quotesStart = liveRepoSrc.indexOf("export async function liveListQuotes");
    const quotesEnd = liveRepoSrc.indexOf("export async function liveQuoteBooking");
    const quotesBody = liveRepoSrc.slice(quotesStart, quotesEnd);
    expect(quotesBody).toMatch(/LIMIT\s+\$\d+\s+OFFSET\s+\$\d+/);

    const studentsStart = liveRepoSrc.indexOf("export async function liveListManagerStudents");
    const studentsEnd = liveRepoSrc.indexOf("export async function liveVerifyDocument");
    const studentsBody = liveRepoSrc.slice(studentsStart, studentsEnd);
    expect(studentsBody).toMatch(/LIMIT\s+\$\d+\s+OFFSET\s+\$\d+/);
    expect(studentsBody).toContain("ANY($1::uuid[])");
  });

  it("parses limit and offset safely in quotes, bookings, and manager students routes", () => {
    expect(readSrc("src/app/api/v1/quotes/route.ts")).toContain("limit");
    expect(readSrc("src/app/api/v1/bookings/route.ts")).toContain("limit");
    expect(readSrc("src/app/api/v1/manager/students/route.ts")).toContain("limit");
  });
});

describe("Scalability fix #6: long-TTL ISR + on-demand revalidation", () => {
  it("sets revalidate = 600 on public home and rooms pages", () => {
    expect(readSrc("src/app/page.tsx")).toContain("export const revalidate = 600;");
    expect(readSrc("src/app/rooms/page.tsx")).toContain("export const revalidate = 600;");
  });

  it("revalidates / and /rooms on settings updates and bed allocations", () => {
    const settingsRoute = readSrc("src/app/api/v1/admin/settings/route.ts");
    const allocRoute = readSrc("src/app/api/v1/allocations/route.ts");

    expect(settingsRoute).toContain('revalidatePath("/")');
    expect(settingsRoute).toContain('revalidatePath("/rooms")');
    expect(allocRoute).toContain('revalidatePath("/")');
    expect(allocRoute).toContain('revalidatePath("/rooms")');
  });
});
