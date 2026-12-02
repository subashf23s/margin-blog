import test from "node:test";
import assert from "node:assert/strict";
import { json, noContent, publicJson } from "../src/lib/response.ts";

test("json responses are untyped-safe and never cached", () => {
  const response = json(201, { post: { slug: "a" } });
  assert.equal(response.statusCode, 201);
  assert.equal(response.headers["content-type"], "application/json; charset=utf-8");
  assert.equal(response.headers["cache-control"], "no-store");
  assert.deepEqual(JSON.parse(response.body), { post: { slug: "a" } });
});

test("public responses allow short shared caching", () => {
  const response = publicJson(200, { posts: [] });
  assert.match(response.headers["cache-control"] ?? "", /s-maxage=60/);
});

test("204 responses have an empty body", () => {
  const response = noContent();
  assert.equal(response.statusCode, 204);
  assert.equal(response.body, "");
});
