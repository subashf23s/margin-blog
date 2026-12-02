import { NextResponse } from "next/server";
import { CognitoError, login } from "@/lib/cognito";
import { TOKEN_COOKIE } from "@/lib/cookies";
import { claimsToSession, decodeJwtPayload } from "@/lib/jwt";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON request body." }, { status: 400 });
  }

  const { email, password } = (body ?? {}) as { email?: unknown; password?: unknown };
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  try {
    const result = await login(email.trim().toLowerCase(), password);
    const session = claimsToSession(decodeJwtPayload(result.idToken));

    const response = NextResponse.json({
      user: session
        ? { email: session.email, name: session.name }
        : { email: email.trim().toLowerCase() },
    });

    response.cookies.set({
      name: TOKEN_COOKIE,
      value: result.idToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: result.expiresIn,
    });

    return response;
  } catch (error) {
    if (error instanceof CognitoError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          needsConfirmation: error.needsConfirmation,
        },
        { status: error.status },
      );
    }

    console.error("Login request failed", error);
    return NextResponse.json({ error: "Sign in failed. Try again." }, { status: 500 });
  }
}
