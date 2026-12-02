import { NextResponse } from "next/server";
import { ApiError, createUploadSlot } from "@/lib/api";
import { getToken } from "@/lib/auth";

export async function POST(request: Request) {
  const token = await getToken();
  if (!token) {
    return NextResponse.json({ error: "Sign in to upload images." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON request body." }, { status: 400 });
  }

  const { filename, contentType, size } = (body ?? {}) as {
    filename?: unknown;
    contentType?: unknown;
    size?: unknown;
  };

  if (typeof filename !== "string" || typeof contentType !== "string" || typeof size !== "number") {
    return NextResponse.json(
      { error: "filename, contentType, and size are required." },
      { status: 400 },
    );
  }

  try {
    const upload = await createUploadSlot(token, { filename, contentType, size });
    return NextResponse.json({ upload });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }

    console.error("Upload slot request failed", error);
    return NextResponse.json({ error: "Could not prepare the upload. Try again." }, { status: 500 });
  }
}
