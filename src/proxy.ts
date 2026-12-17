import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { auth } from "@/auth";
import { denied, isAdmin, privateHeaders } from "@/lib/auth/access";

function gate(request: NextRequest, allowed: boolean) {
  const path = request.nextUrl.pathname;
  if (!allowed && path.startsWith("/api/admin")) return denied();
  if (!allowed && path.startsWith("/dashboard") && path !== "/dashboard/login") {
    return NextResponse.redirect(new URL("/dashboard/login", request.url), { headers: privateHeaders });
  }
  return NextResponse.next({ headers: privateHeaders });
}

const authenticated = auth((request, _event: NextFetchEvent) => gate(request, isAdmin(request.auth?.user?.email)));

export function proxy(request: NextRequest, event: NextFetchEvent) {
  if (process.env.ENABLE_AUTH !== "true" || request.nextUrl.pathname.startsWith("/api/auth/")) {
    return gate(request, false);
  }
  return authenticated(request, event);
}

export const config = { matcher: ["/dashboard/:path*", "/api/admin/:path*", "/api/auth/:path*"] };
