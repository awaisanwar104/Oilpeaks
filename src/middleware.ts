import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Coarse gate: redirect to /login when no session cookie is present.
// Real verification (signature + expiry + shop scoping) happens server-side
// in requireShopId(); this only avoids rendering the app shell for logged-out
// visitors.
const COOKIE = "oilpeaks_session";

export function middleware(req: NextRequest) {
  if (!req.cookies.has(COOKIE)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/pos/:path*",
    "/products/:path*",
    "/vehicles/:path*",
    "/reminders/:path*",
    "/incomes/:path*",
    "/invoices/:path*",
    "/expenses/:path*",
    "/suppliers/:path*",
    "/purchases/:path*",
    "/analytics/:path*",
    "/reports/:path*",
    "/activity/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
