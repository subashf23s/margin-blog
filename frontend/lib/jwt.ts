export type JwtClaims = Record<string, unknown>;

/**
 * Decode a JWT payload for presentation only. This does not verify the
 * signature; the API Gateway JWT authorizer is the security boundary.
 */
export function decodeJwtPayload(token: string): JwtClaims | null {
  const part = token.split(".")[1];
  if (!part) return null;

  try {
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as JwtClaims;
  } catch {
    return null;
  }
}

export function claimsToSession(claims: JwtClaims | null): {
  userId: string;
  email: string;
  name: string;
  exp: number;
} | null {
  if (!claims || typeof claims.sub !== "string" || !claims.sub) return null;

  // Expiry is enforced by the cookie maxAge and by the API's JWT authorizer.
  // Do not read the clock here: this runs during prerendering of the shell.
  const exp = typeof claims.exp === "number" ? claims.exp : 0;

  const email = typeof claims.email === "string" ? claims.email : "";
  const claimName = typeof claims.name === "string" ? claims.name.trim() : "";

  return {
    userId: claims.sub,
    email,
    name: claimName || email.split("@")[0] || "Anonymous",
    exp,
  };
}
