import { NextResponse } from "next/server";
import { getPublicVapidKey, isPushConfigured } from "@/lib/push/web-push";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    {
      data: {
        configured: isPushConfigured(),
        publicKey: getPublicVapidKey(),
      },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
