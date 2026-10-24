import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: send visitors without a session cookie to the sign-in
// pop-up and bring them back afterwards. The cookie isn't verified here; pages
// still read the session themselves.

export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/welcome", "/dashboard", "/map", "/register", "/report", "/admin/:path*"],
};
