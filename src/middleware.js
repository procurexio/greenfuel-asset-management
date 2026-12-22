import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req) {
  const path = req.nextUrl.pathname;
  const api = path.startsWith("/api/");
  if (api && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const site = req.headers.get("sec-fetch-site");
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    // Nginx must preserve Host. APP_URL may supply the public origin behind a proxy.
    try {
      const expected = process.env.APP_URL ? new URL(process.env.APP_URL).origin : null;
      if ((site && site !== "same-origin" && site !== "none") ||
          (origin && site !== "same-origin" && (expected ? origin !== expected : new URL(origin).host !== host))) {
        return NextResponse.json({ message: "Untrusted origin" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ message: "Invalid origin" }, { status: 403 });
    }
  }
  if (path === "/api/auth" || path === "/api/auth/logout") return NextResponse.next();

  const token = req.cookies.get("token")?.value;
  try {
    if (!token || !process.env.JWT_SECRET) throw new Error();
    const key = new TextEncoder().encode(process.env.JWT_SECRET);
    await jwtVerify(token, key, { algorithms: ["HS256"], requiredClaims: ["exp", "binding"] });
    return NextResponse.next();
  } catch {
    const response = api
      ? NextResponse.json({ message: "Unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/", req.url));
    if (token) response.cookies.delete("token");
    return response;
  }
}

export const config = { matcher: ["/api/:path*", "/dashboard/:path*"] };
