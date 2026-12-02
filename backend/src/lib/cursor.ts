const CURSOR_VERSION = 1;

/**
 * DynamoDB LastEvaluatedKey encoded as an opaque base64url cursor.
 * Stored in the response so clients never depend on table key shapes.
 */
export function encodeCursor(key: Record<string, unknown> | undefined): string | null {
  if (!key) return null;
  return Buffer.from(JSON.stringify({ v: CURSOR_VERSION, key }), "utf8").toString("base64url");
}

export function decodeCursor(cursor: string | null | undefined): Record<string, unknown> | undefined {
  if (!cursor) return undefined;

  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as {
      v?: number;
      key?: unknown;
    };

    if (parsed.v !== CURSOR_VERSION || typeof parsed.key !== "object" || parsed.key === null) {
      return undefined;
    }

    const key = parsed.key as Record<string, unknown>;
    if (typeof key.PK !== "string" || typeof key.SK !== "string") {
      return undefined;
    }

    return key;
  } catch {
    return undefined;
  }
}
