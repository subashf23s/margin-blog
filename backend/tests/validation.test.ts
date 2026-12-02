import test from "node:test";
import assert from "node:assert/strict";
import { parseCreateInput, parseLimit, parseUpdateInput } from "../src/lib/validation.ts";

test("create input defaults to a draft and trims fields", () => {
  const input = parseCreateInput({ title: "  Hello  ", content: "  Body  " });
  assert.deepEqual(input, {
    title: "Hello",
    content: "Body",
    contentFormat: "text",
    excerpt: undefined,
    status: "DRAFT",
  });
});

test("create input accepts an explicit published status", () => {
  const input = parseCreateInput({
    title: "Hello",
    content: "Body",
    excerpt: "Short",
    status: "PUBLISHED",
  });
  assert.equal(input.status, "PUBLISHED");
  assert.equal(input.excerpt, "Short");
});

test("create input rejects missing or invalid fields", () => {
  assert.throws(() => parseCreateInput({ content: "Body" }), /title is required/);
  assert.throws(() => parseCreateInput({ title: "Hello" }), /content is required/);
  assert.throws(
    () => parseCreateInput({ title: "Hello", content: "Body", status: "ARCHIVED" }),
    /status must be DRAFT or PUBLISHED/,
  );
  assert.throws(() => parseCreateInput("not an object"), /JSON object/);
});

test("update input requires at least one field", () => {
  assert.throws(() => parseUpdateInput({}), /at least one field/);
  const input = parseUpdateInput({ title: "New" });
  assert.equal(input.title, "New");
  assert.equal(input.content, undefined);
  assert.equal(input.status, undefined);
});

test("update input rejects empty title and content", () => {
  assert.throws(() => parseUpdateInput({ title: "   " }), /title cannot be empty/);
  assert.throws(() => parseUpdateInput({ content: "" }), /content cannot be empty/);
});

test("limit is bounded", () => {
  assert.equal(parseLimit(undefined), 10);
  assert.equal(parseLimit("5"), 5);
  assert.throws(() => parseLimit("0"), /between 1 and 50/);
  assert.throws(() => parseLimit("51"), /between 1 and 50/);
  assert.throws(() => parseLimit("2.5"), /between 1 and 50/);
});

test("content format is explicit and constrained", () => {
  assert.equal(parseCreateInput({ title: "Hi", content: "<p>x</p>" }).contentFormat, "text");
  assert.equal(
    parseCreateInput({ title: "Hi", content: "<p>x</p>", contentFormat: "html" }).contentFormat,
    "html",
  );
  assert.throws(
    () => parseCreateInput({ title: "Hi", content: "x", contentFormat: "markdown" }),
    /contentFormat must be text or html/,
  );
  assert.throws(
    () => parseUpdateInput({ contentFormat: "html" }),
    /contentFormat requires content/,
  );
});
