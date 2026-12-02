import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "./cookies";
import { claimsToSession, decodeJwtPayload } from "./jwt";
import type { Session } from "./types";

/** Read the Cognito ID token from the httpOnly session cookie. */
export async function getToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(TOKEN_COOKIE)?.value ?? null;
}

/**
 * Resolve the current user from the session cookie. Used for navigation and
 * display only; authorization is enforced by the API Gateway JWT authorizer.
 */
export async function getSession(): Promise<Session | null> {
  const token = await getToken();
  if (!token) return null;
  return claimsToSession(decodeJwtPayload(token));
}
