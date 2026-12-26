import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const FORBIDDEN_CLIENT_SECRETS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "DATABASE_URL",
  "SESSION_SECRET",
  "PAYSTACK_SECRET_KEY",
  "PAYSTACK_WEBHOOK_SECRET",
  "RESEND_API_KEY",
  "SMS_PROVIDER_API_KEY",
];

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

describe("Environment & Secrets Exposure Audit (env-secrets-audit)", () => {
  it("ensures zero server-only secrets are referenced in any client component", () => {
    const srcFiles = walkFiles(path.resolve(process.cwd(), "src"));
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      if (!content.includes('"use client"') && !content.includes("'use client'")) {
        continue;
      }
      for (const secret of FORBIDDEN_CLIENT_SECRETS) {
        expect(content, `Client file ${file} must not reference ${secret}`).not.toContain(secret);
      }
    }
  });

  it("ensures .env.local is gitignored", () => {
    const gitignore = fs.readFileSync(path.resolve(process.cwd(), ".gitignore"), "utf8");
    expect(gitignore).toContain(".env.local");
  });
});
