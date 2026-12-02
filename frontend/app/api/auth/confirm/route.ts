import { NextResponse } from "next/server";
import { CognitoError, confirmSignup } from "@/lib/cognito";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON request body." }, { status: 400 });
  }

  const { email, code } = (body ?? {}) as { email?: unknown; code?: unknown };
  if (typeof email !== "string" || !email.trim()) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }
  if (typeof code !== "string" || !code.trim()) {
    return NextResponse.json({ error: "Enter the confirmation code from your email." }, { status: 400 });
  }

  try {
    await confirmSignup(email.trim().toLowerCase(), code);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof CognitoError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }

    console.error("Confirm request failed", error);
    return NextResponse.json({ error: "Could not confirm the account. Try again." }, { status: 500 });
  }
}
