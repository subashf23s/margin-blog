import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "./lib/cookies";
import { claimsToSession, decodeJwtPayload } from "./lib/jwt";

/**
 * Navigation guard only. The session cookie is decoded here for UX, not
 * trusted as proof of identity. The API's JWT authorizer is the security
 * boundary for every write.
 */
export function proxy(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const session = token ? claimsToSession(decodeJwtPayload(token)) : null;

  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/write", "/write/:path*", "/dashboard"],
};
