import { NextRequest, NextResponse } from "next/server";

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser / same-origin navigations may omit Origin
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// Protect authenticated portals (cookie presence) and block cross-site mutating API requests.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    const method = req.method.toUpperCase();
    const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);
    if (isMutation && !sameOrigin(req)) {
      return NextResponse.json(
        { type: "request.origin_mismatch", title: "Invalid request origin", detail: "Cross-site requests are not allowed." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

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
    "/profile/:path*",
    "/profile",
    "/api/:path*",
  ],
};
