import test from "node:test";
import assert from "node:assert/strict";
import { decodeCursor, encodeCursor } from "../src/lib/cursor.ts";

test("cursor round-trips a DynamoDB last evaluated key", () => {
  const key = { PK: "STATUS#PUBLISHED", SK: "2026-11-26T09:15:00.000Z#a-post" };
  const cursor = encodeCursor(key);
  assert.ok(cursor);
  assert.deepEqual(decodeCursor(cursor), key);
});

test("cursor is opaque base64url", () => {
  const cursor = encodeCursor({ PK: "POST#a", SK: "#METADATA" });
  assert.ok(cursor);
  assert.match(cursor, /^[A-Za-z0-9_-]+$/);
});

test("encodeCursor returns null without a key", () => {
  assert.equal(encodeCursor(undefined), null);
});

test("decodeCursor rejects malformed or foreign cursors", () => {
  assert.equal(decodeCursor(undefined), undefined);
  assert.equal(decodeCursor(""), undefined);
  assert.equal(decodeCursor("not-base64!"), undefined);
  assert.equal(decodeCursor(Buffer.from("{\"v\":1}").toString("base64url")), undefined);
  assert.equal(
    decodeCursor(Buffer.from(JSON.stringify({ v: 2, key: { PK: "a", SK: "b" } })).toString("base64url")),
    undefined,
  );
  assert.equal(
    decodeCursor(Buffer.from(JSON.stringify({ v: 1, key: { PK: 1, SK: "b" } })).toString("base64url")),
    undefined,
  );
});
