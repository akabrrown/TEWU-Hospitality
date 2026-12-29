import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { hasPermission } from "@/lib/auth/permissions";
import { updateDefaultQuoteNoteSchema, updateQuoteSettingsSchema } from "@/lib/domain/schemas";
import {
  svcGetSettings,
  svcUpdateDefaultQuoteNote,
  svcUpdateQuoteSettings,
} from "@/lib/data/service";
import { createProblem } from "@/lib/format";

function canManageQuotes(role: Parameters<typeof hasPermission>[0]): boolean {
  return hasPermission(role, "bookings.review") || hasPermission(role, "admin.settings");
}

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  if (!canManageQuotes(auth.session.role)) {
    return NextResponse.json(
      createProblem(
        403,
        "auth.forbidden",
        "Manager or Super Admin required",
        "Only Managers and Super Admins can view or update quote bank details."
      ),
      { status: 403 }
    );
  }

  try {
    const s = await svcGetSettings(req.headers.get("host"));
    return jsonOk(
      {
        defaultQuoteNote: s.defaultQuoteNote,
        quoteBankDetails: s.quoteBankDetails,
        autoSendQuote: s.autoSendQuote,
      },
      "/api/v1/settings/quote-note",
      startedAt
    );
  } catch (err) {
    return handleApiError(err, "/api/v1/settings/quote-note", startedAt);
  }
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, undefined, true);
  if ("error" in auth) return auth.error;

  if (!canManageQuotes(auth.session.role)) {
    return NextResponse.json(
      createProblem(
        403,
        "auth.forbidden",
        "Manager or Super Admin required",
        "Only Managers and Super Admins can update quote bank details."
      ),
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const host = req.headers.get("host");

    // Structured bank details + auto-quote toggle (preferred path)
    if (body && typeof body === "object" && "bankDetails" in body) {
      const parsed = updateQuoteSettingsSchema.safeParse(body);
      if (!parsed.success) {
        const fieldErrors: Record<string, string[]> = {};
        for (const issue of parsed.error.issues) {
          const key = issue.path.join(".");
          if (key) {
            fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
          }
        }
        return NextResponse.json(
          createProblem(
            400,
            "validation.failed",
            "Check bank payment details",
            "Fill in Bank Name, Account Name, Account Number, and Branch before enabling auto-quote.",
            fieldErrors
          ),
          { status: 400 }
        );
      }
      const updated = await svcUpdateQuoteSettings(
        parsed.data,
        auth.session.userId,
        auth.session.role,
        host
      );
      revalidatePath("/manager");
      revalidatePath("/manager/quotes");
      return jsonOk(updated, "/api/v1/settings/quote-note", startedAt);
    }

    // Legacy plain default note update (backward-compatible)
    const parsed = updateDefaultQuoteNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check default bank details",
          "Enter between 10 and 600 characters of bank payment instructions.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const updated = await svcUpdateDefaultQuoteNote(
      parsed.data.defaultQuoteNote,
      auth.session.userId,
      auth.session.role,
      host
    );
    revalidatePath("/manager");
    revalidatePath("/manager/quotes");
    return jsonOk(updated, "/api/v1/settings/quote-note", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/settings/quote-note", startedAt);
  }
}
