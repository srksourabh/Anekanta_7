import { type NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  // Middleware disabled — auth handled per-page via Supabase server client
  // Re-enable when Supabase connection is stable
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
