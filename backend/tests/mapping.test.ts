import test from "node:test";
import assert from "node:assert/strict";
import type { PostRecord } from "../src/types/index.ts";
import {
  fromPostItem,
  toOwnPost,
  toOwnSummaryFromItem,
  toPostItem,
  toSummaryFromItem,
} from "../src/lib/mapping.ts";

const base: PostRecord = {
  slug: "a-post",
  title: "A post",
  excerpt: "Short summary",
  content: "Body text",
  contentFormat: "text",
  status: "PUBLISHED",
  authorId: "user-1",
  authorName: "Ada",
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-02T10:00:00.000Z",
  publishedAt: "2026-11-02T10:00:00.000Z",
};

test("published posts populate the public feed index", () => {
  const item = toPostItem(base);
  assert.equal(item.PK, "POST#a-post");
  assert.equal(item.SK, "#METADATA");
  assert.equal(item.GSI1PK, "STATUS#PUBLISHED");
  assert.equal(item.GSI1SK, "2026-11-02T10:00:00.000Z#a-post");
  assert.equal(item.GSI2PK, "AUTHOR#user-1");
});

test("drafts stay out of the public feed index", () => {
  const item = toPostItem({ ...base, status: "DRAFT", publishedAt: null });
  assert.equal(item.GSI1PK, undefined);
  assert.equal(item.GSI1SK, undefined);
  assert.equal(item.GSI2PK, "AUTHOR#user-1");
});

test("items round-trip through the domain record", () => {
  const item = toPostItem(base) as unknown as Record<string, unknown>;
  assert.deepEqual(fromPostItem(item), base);
});

test("projected list items map into summaries", () => {
  const item = {
    slug: "a-post",
    title: "A post",
    excerpt: "Short summary",
    authorName: "Ada",
    publishedAt: "2026-11-02T10:00:00.000Z",
    updatedAt: "2026-11-02T10:00:00.000Z",
    createdAt: "2026-11-01T10:00:00.000Z",
    status: "PUBLISHED",
  };

  assert.deepEqual(toSummaryFromItem(item), {
    slug: "a-post",
    title: "A post",
    excerpt: "Short summary",
    authorName: "Ada",
    publishedAt: "2026-11-02T10:00:00.000Z",
    updatedAt: "2026-11-02T10:00:00.000Z",
  });

  assert.equal(toOwnSummaryFromItem(item).status, "PUBLISHED");
  assert.equal(toOwnSummaryFromItem(item).createdAt, "2026-11-01T10:00:00.000Z");
});

test("own post includes draft state and content", () => {
  const own = toOwnPost({ ...base, status: "DRAFT", publishedAt: null });
  assert.equal(own.status, "DRAFT");
  assert.equal(own.content, "Body text");
  assert.equal(own.publishedAt, null);
});

test("malformed items fail loudly instead of returning empty data", () => {
  assert.throws(
    () => fromPostItem({ status: "DRAFT", publishedAt: null, slug: "x" }),
    /missing string field/,
  );
  assert.throws(
    () => fromPostItem({ ...toPostItem(base), status: "ARCHIVED" }),
    /invalid "status"/,
  );
});

test("items written before rich text default to the text format", () => {
  const item = toPostItem(base) as unknown as Record<string, unknown>;
  delete item.contentFormat;
  assert.equal(fromPostItem(item).contentFormat, "text");
});

test("malformed content formats are rejected", () => {
  assert.throws(
    () => fromPostItem({ ...toPostItem(base), contentFormat: "markdown" }),
    /invalid "contentFormat"/,
  );
});
