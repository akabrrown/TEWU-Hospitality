import { NextRequest, NextResponse } from "next/server";

// Pillar E: Narrow matcher restricted strictly to authenticated role portals (0 invocations on public pages)
export function middleware(req: NextRequest) {
  const hasSessionCookie = Boolean(req.cookies.get("tewu_session")?.value);
  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/student/:path*",
    "/porter/:path*",
    "/manager/:path*",
    "/owner/:path*",
    "/laundry/:path*",
    "/admin/:path*",
  ],
};
