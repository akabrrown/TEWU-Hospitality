import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as schemas from "@/lib/domain/schemas";
import * as wa from "@/lib/notifications/whatsapp";

describe("Default bank payment details template & auto-quote", () => {
  it("validates multiline bank details and enforces 10..600 char bounds", () => {
    const fn = schemas.updateDefaultQuoteNoteSchema;
    expect(fn.safeParse({ defaultQuoteNote: "short" }).success).toBe(false);
    expect(fn.safeParse({ defaultQuoteNote: "A".repeat(601) }).success).toBe(false);

    const sample = [
      "Bank: Fidelity Bank Ghana",
      "Account Name: TEWU Premium Hostel Limited",
      "Account Number: 1070035471818",
      "Branch: Ridge",
      "Reference: Use your Quote #",
    ].join("\n");
    const parsed = fn.safeParse({ defaultQuoteNote: sample });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.defaultQuoteNote).toContain("1070035471818");
  });

  it("validates structured bank details (bank, account name, account number, branch)", () => {
    const s = (schemas as Record<string, unknown>).updateQuoteSettingsSchema as
      | { safeParse: (v: unknown) => { success: boolean; data?: Record<string, unknown> } }
      | undefined;
    expect(s).toBeDefined();

    // Turning auto-send ON without bank details must fail validation
    expect(
      s!.safeParse({
        autoSendQuote: true,
        bankDetails: { bankName: "", accountName: "", accountNumber: "", branch: "" },
      }).success
    ).toBe(false);

    const valid = s!.safeParse({
      autoSendQuote: true,
      bankDetails: {
        bankName: "Fidelity Bank Ghana",
        accountName: "TEWU Premium Hostel Limited",
        accountNumber: "1070035471818",
        branch: "Ridge",
        extraNote: "Keep your deposit slip safe for check-in.",
      },
    });
    expect(valid.success).toBe(true);
  });

  it("formats a warm, human, structured bank payment message with manual payment & allocation note", () => {
    const fmt = (wa as Record<string, unknown>).formatHumanizedQuoteMessage as
      | ((d: {
          bankName: string;
          accountName: string;
          accountNumber: string;
          branch: string;
          extraNote?: string;
        }, quoteNo?: string) => string)
      | undefined;
    expect(fmt).toBeDefined();
    const text = fmt!(
      {
        bankName: "Fidelity Bank Ghana",
        accountName: "TEWU Premium Hostel Limited",
        accountNumber: "1070035471818",
        branch: "Ridge",
        extraNote: "Bring your slip on move-in day.",
      },
      "QT-2026-100009"
    );
    expect(text).toContain("Bank: Fidelity Bank Ghana");
    expect(text).toContain("Account Name: TEWU Premium Hostel Limited");
    expect(text).toContain("Account Number: 1070035471818");
    expect(text).toContain("Branch: Ridge");
    expect(text).toContain("QT-2026-100009");
    expect(text).toContain("manually");
    expect(text).toContain("Bring your slip on move-in day.");
  });

  it("allows up to 600 characters on sendQuoteSchema.quoteNote", () => {
    const ok = schemas.sendQuoteSchema.safeParse({
      quotedAmountGhs: 15000,
      quoteNote: "B".repeat(580),
    });
    expect(ok.success).toBe(true);
  });

  it("exposes autoSendQuote & quoteBankDetails in live-repo and supports auto-quote on creation", () => {
    const liveRepo = fs.readFileSync(
      path.join(process.cwd(), "src/lib/db/live-repo.ts"),
      "utf8"
    );
    expect(liveRepo).toContain("autoSendQuote:");
    expect(liveRepo).toContain("quoteBankDetails:");
    expect(liveRepo).toContain("quote.auto_sent");
    expect(liveRepo).toContain("export async function liveUpdateDefaultQuoteNote");
  });

  it("registers /api/v1/settings/quote-note with manager or super_admin auth check", () => {
    const routePath = path.join(process.cwd(), "src/app/api/v1/settings/quote-note/route.ts");
    expect(fs.existsSync(routePath)).toBe(true);
    const src = fs.readFileSync(routePath, "utf8");
    expect(src).toContain("bookings.review");
    expect(src).toContain("admin.settings");
  });
});
