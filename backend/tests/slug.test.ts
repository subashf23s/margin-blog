import test from "node:test";
import assert from "node:assert/strict";
import { excerptFromContent } from "../src/lib/content.ts";
import { slugify } from "../src/lib/slug.ts";

test("slugify normalizes titles into URL-safe slugs", () => {
  assert.equal(slugify("The Quiet Case for a Slower Web"), "the-quiet-case-for-a-slower-web");
  assert.equal(slugify("  Hello,   World!  "), "hello-world");
  assert.equal(slugify("Café déjà vu"), "cafe-deja-vu");
  assert.equal(slugify("Notes & drafts: 2026"), "notes-drafts-2026");
});

test("slugify falls back to a stable default", () => {
  assert.equal(slugify("***"), "post");
  assert.equal(slugify(""), "post");
});

test("slugify caps length without a trailing hyphen", () => {
  const slug = slugify("a".repeat(120));
  assert.equal(slug.length, 80);
  assert.ok(!slug.endsWith("-"));
});

test("excerptFromContent strips light markdown and collapses whitespace", () => {
  const excerpt = excerptFromContent("## Heading\n\n> A quote\n\n- one\n- two\n\n**bold** text");
  assert.equal(excerpt, "Heading A quote one two bold text");
});

test("excerptFromContent truncates on a word boundary", () => {
  const excerpt = excerptFromContent("word ".repeat(100), "text", 20);
  assert.ok(excerpt.length <= 21, `unexpected length ${excerpt.length}`);
  assert.ok(excerpt.endsWith("…"));
  assert.ok(!excerpt.includes("  "));
});
