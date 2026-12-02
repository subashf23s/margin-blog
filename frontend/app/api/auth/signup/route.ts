import { NextResponse } from "next/server";
import { CognitoError, signup } from "@/lib/cognito";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON request body." }, { status: 400 });
  }

  const { email, password, name } = (body ?? {}) as {
    email?: unknown;
    password?: unknown;
    name?: unknown;
  };

  if (typeof email !== "string" || !email.trim() || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (typeof password !== "string" || password.length < 10) {
    return NextResponse.json({ error: "Use a password with at least 10 characters." }, { status: 400 });
  }
  const displayName = typeof name === "string" ? name.trim() : "";
  if (!displayName) {
    return NextResponse.json({ error: "Tell readers what name to show." }, { status: 400 });
  }
  if (displayName.length > 100) {
    return NextResponse.json({ error: "Keep the display name under 100 characters." }, { status: 400 });
  }

  try {
    const result = await signup(email.trim().toLowerCase(), password, displayName);
    return NextResponse.json({
      needsConfirmation: !result.userConfirmed,
      userConfirmed: result.userConfirmed,
    });
  } catch (error) {
    if (error instanceof CognitoError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }

    console.error("Sign up request failed", error);
    return NextResponse.json({ error: "Could not create the account. Try again." }, { status: 500 });
  }
}
