import { NextRequest, NextResponse } from "next/server";
import { requireAuth, jsonOk, handleApiError } from "@/lib/api-helpers";
import { updateCategoryRateSchema } from "@/lib/domain/schemas";
import { tewuEngine } from "@/lib/domain/engine";
import { createProblem } from "@/lib/format";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "fees.manage");
  if ("error" in auth) return auth.error;

  const categories = tewuEngine.getCategoryAvailability().map((c) => ({
    ...c,
    pricePesewas: tewuEngine.getCategoryPricePesewas(c.slug),
  }));

  return jsonOk({ categories, settings: tewuEngine.settings }, "/api/v1/owner/rates", startedAt);
}

export async function PATCH(req: NextRequest) {
  const startedAt = performance.now();
  const auth = await requireAuth(req, "fees.manage", true);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateCategoryRateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createProblem(
          400,
          "validation.failed",
          "Check category rate",
          "Enter a valid room rate between GH₵ 1,000 and GH₵ 100,000.",
          parsed.error.flatten().fieldErrors
        ),
        { status: 400 }
      );
    }

    const updated = tewuEngine.updateCategoryRate(
      parsed.data.categorySlug,
      Math.round(parsed.data.priceGhs * 100),
      auth.session.userId,
      auth.session.role
    );
    return jsonOk(updated, "/api/v1/owner/rates", startedAt);
  } catch (err) {
    return handleApiError(err, "/api/v1/owner/rates", startedAt);
  }
}
