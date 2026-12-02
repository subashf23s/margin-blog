import test from "node:test";
import assert from "node:assert/strict";
import {
  ALLOWED_IMAGE_TYPES,
  imageKey,
  MAX_IMAGE_BYTES,
  parseUploadInput,
  uploadConditions,
} from "../src/lib/images.ts";

test("accepts supported image types within the size limit", () => {
  const input = parseUploadInput({ filename: "photo.png", contentType: "image/png", size: 1024 });
  assert.equal(input.contentType, "image/png");
  assert.equal(input.size, 1024);
  assert.deepEqual(ALLOWED_IMAGE_TYPES, [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/gif",
  ]);
});

test("rejects unsupported types, oversized files, and bad input", () => {
  assert.throws(
    () => parseUploadInput({ filename: "x.svg", contentType: "image/svg+xml", size: 10 }),
    /contentType must be/,
  );
  assert.throws(
    () => parseUploadInput({ filename: "x.png", contentType: "image/png", size: MAX_IMAGE_BYTES + 1 }),
    /5 MB or smaller/,
  );
  assert.throws(() => parseUploadInput({ contentType: "image/png", size: 10 }), /filename/);
  assert.throws(() => parseUploadInput(null), /JSON object/);
});

test("keys are namespaced by author and use a safe extension", () => {
  const key = imageKey("user-1", "image/jpeg");
  assert.match(key, /^images\/user-1\/\d{4}\/[0-9a-f-]{36}\.jpg$/);
  assert.equal(imageKey("user-1", "image/jpeg").includes(".."), false);
  assert.throws(() => imageKey("user-1", "text/html"), /Unsupported image type/);
});

test("presigned upload conditions pin key, type, and size", () => {
  assert.deepEqual(uploadConditions("images/u/a.png", "image/png"), [
    ["eq", "$key", "images/u/a.png"],
    ["eq", "$Content-Type", "image/png"],
    ["content-length-range", 1, MAX_IMAGE_BYTES],
  ]);
});
