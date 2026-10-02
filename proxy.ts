import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: send signed-out visitors to the sign-in pop-up and
// bring them back afterwards. Pages still read the session themselves.
// Keep in step with SESSION_COOKIE in lib/auth.ts.
const SESSION_COOKIE = "cp_sample_session";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/welcome", "/dashboard", "/map", "/register", "/report", "/admin/:path*"],
};
