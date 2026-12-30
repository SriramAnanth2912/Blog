import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  const token = request.cookies.get("admin_session")?.value;

  if (!token) {
    return NextResponse.redirect(loginUrl);
  }

  try {
    const secret = process.env.AUTH_SECRET ?? "";

    await jwtVerify(token, new TextEncoder().encode(secret));

    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("admin_session");
    return response;
  }
}

export const config = {
  matcher: ["/admin", "/admin/:path*"]
};
