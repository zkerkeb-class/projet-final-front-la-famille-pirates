import { NextRequest, NextResponse } from "next/server";

// Server-side route protection for the admin dashboard.
// Redirects unauthenticated users to /admin/login.
// NOTE: This only checks cookie *existence*, not validity —
// the actual session forgery vulnerabilities remain in the API routes.
export function middleware(request: NextRequest) {
  const session = request.cookies.get("admin_session");

  if (!session?.value) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/dashboard/:path*"],
};
