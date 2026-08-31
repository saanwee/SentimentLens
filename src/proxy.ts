import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readSession } from "@/lib/session";

const PROTECTED_PREFIXES = ["/upload", "/dashboard"];
const AUTH_ROUTES = ["/login", "/signup"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

// Optimistic-only: reads the session from the signed cookie without hitting
// the database. The real, authoritative check happens server-side via
// verifySession() in each protected page — see src/lib/dal.ts.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const protectedRoute = isProtected(pathname);
  const authRoute = AUTH_ROUTES.includes(pathname);

  if (!protectedRoute && !authRoute) return NextResponse.next();

  const session = await readSession();

  if (protectedRoute && !session?.userId) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (authRoute && session?.userId) {
    return NextResponse.redirect(new URL("/upload", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
