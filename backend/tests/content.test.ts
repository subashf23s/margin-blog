import test from "node:test";
import assert from "node:assert/strict";
import { excerptFromContent, hasRenderableContent } from "../src/lib/content.ts";
import { htmlToPlainText, sanitizePostHtml } from "../src/lib/sanitize.ts";

process.env.IMAGE_CDN_URL = "https://cdn.example.com";

const CDN_IMAGE = '<img src="https://cdn.example.com/images/u/2026/a.jpg" alt="A">';

test("html excerpts read like prose", () => {
  const html = "<h2>Heading</h2><p>First <strong>bold</strong> line.</p><ul><li>One</li></ul>";
  assert.equal(excerptFromContent(html, "html"), "Heading First bold line. One");
  assert.equal(htmlToPlainText("<p>a &amp; b</p>"), "a & b");
  assert.equal(htmlToPlainText("<p>&#999999999; &#169;</p>"), "� ©");
});

test("html excerpts truncate on a word boundary", () => {
  const excerpt = excerptFromContent(`<p>${"word ".repeat(100)}</p>`, "html", 20);
  assert.ok(excerpt.length <= 21, `unexpected length ${excerpt.length}`);
  assert.ok(excerpt.endsWith("…"));
});

test("images alone still count as content", () => {
  assert.equal(hasRenderableContent(CDN_IMAGE, "html"), true);
  assert.equal(hasRenderableContent("<p>  </p>", "html"), false);
  assert.equal(hasRenderableContent("", "html"), false);
});

test("sanitizer keeps supported formatting and links", () => {
  const html =
    '<h2>Title</h2><p><strong>bold</strong> <em>it</em> <s>gone</s></p><blockquote>q</blockquote><ul><li>one</li></ul><pre><code>x</code></pre><hr>';
  const clean = sanitizePostHtml(html);
  assert.match(clean, /<h2>Title<\/h2>/);
  assert.match(clean, /<strong>bold<\/strong>/);
  assert.match(clean, /<blockquote>q<\/blockquote>/);
  assert.match(clean, /<hr \/>|<hr>/);
});

test("sanitizer strips scripts, handlers, and inline styles", () => {
  const clean = sanitizePostHtml(
    '<p style="color:red" onclick="steal()">ok</p><script>alert(1)</script><iframe src="https://evil.test"></iframe>',
  );
  assert.equal(clean.includes("script"), false);
  assert.equal(clean.includes("iframe"), false);
  assert.equal(clean.includes("onclick"), false);
  assert.equal(clean.includes("style"), false);
  assert.match(clean, /<p>ok<\/p>/);
});

test("sanitizer rejects foreign images and dangerous links", () => {
  const clean = sanitizePostHtml(
    '<img src="https://evil.test/a.jpg"><a href="javascript:alert(1)">x</a><a href="https://example.com">y</a>',
  );
  assert.equal(clean.includes("evil.test"), false);
  assert.equal(clean.includes("javascript:"), false);
  assert.match(clean, /href="https:\/\/example.com"/);
  assert.match(clean, /rel="noopener noreferrer nofollow"/);
});

test("sanitizer marks cdn images for lazy loading", () => {
  const clean = sanitizePostHtml(CDN_IMAGE);
  assert.match(clean, /src="https:\/\/cdn\.example\.com\/images\/u\/2026\/a\.jpg"/);
  assert.match(clean, /loading="lazy"/);
  assert.match(clean, /decoding="async"/);
});
