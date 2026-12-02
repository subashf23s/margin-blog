import type {
  OwnPost,
  OwnPostSummary,
  PostRecord,
  PostSummary,
  PublicPost,
} from "../types/index.ts";
import { Keys } from "./dynamo.ts";

export interface PostItem {
  PK: string;
  SK: string;
  GSI1PK?: string;
  GSI1SK?: string;
  GSI2PK: string;
  GSI2SK: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  contentFormat?: PostRecord["contentFormat"];
  status: PostRecord["status"];
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export function toPostItem(post: PostRecord): PostItem {
  const item: PostItem = {
    ...Keys.post(post.slug),
    GSI2PK: Keys.author(post.authorId),
    GSI2SK: Keys.feedSort(post.createdAt, post.slug),
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    contentFormat: post.contentFormat,
    status: post.status,
    authorId: post.authorId,
    authorName: post.authorName,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    publishedAt: post.publishedAt,
  };

  // Drafts are intentionally absent from the public feed index.
  if (post.status === "PUBLISHED" && post.publishedAt) {
    item.GSI1PK = Keys.publishedStatus;
    item.GSI1SK = Keys.feedSort(post.publishedAt, post.slug);
  }

  return item;
}

function stringField(item: Record<string, unknown>, field: string): string {
  const value = item[field];
  if (typeof value !== "string") {
    throw new Error(`Post item is missing string field "${field}"`);
  }
  return value;
}

export function fromPostItem(item: Record<string, unknown>): PostRecord {
  const status = item.status;
  if (status !== "DRAFT" && status !== "PUBLISHED") {
    throw new Error('Post item has an invalid "status"');
  }

  const publishedAt = item.publishedAt;
  if (publishedAt !== null && typeof publishedAt !== "string") {
    throw new Error('Post item has an invalid "publishedAt"');
  }

  // Posts written before rich text shipped have no contentFormat.
  const format = item.contentFormat ?? "text";
  if (format !== "text" && format !== "html") {
    throw new Error('Post item has an invalid "contentFormat"');
  }

  return {
    slug: stringField(item, "slug"),
    title: stringField(item, "title"),
    excerpt: stringField(item, "excerpt"),
    content: stringField(item, "content"),
    contentFormat: format,
    status,
    authorId: stringField(item, "authorId"),
    authorName: stringField(item, "authorName"),
    createdAt: stringField(item, "createdAt"),
    updatedAt: stringField(item, "updatedAt"),
    publishedAt,
  };
}

function dateField(item: Record<string, unknown>, field: string): string | null {
  const value = item[field];
  if (value !== null && typeof value !== "string") {
    throw new Error(`Post item has an invalid "${field}"`);
  }
  return value;
}

/** Map a projected list item without requiring the full post body. */
export function toSummaryFromItem(item: Record<string, unknown>): PostSummary {
  return {
    slug: stringField(item, "slug"),
    title: stringField(item, "title"),
    excerpt: stringField(item, "excerpt"),
    authorName: stringField(item, "authorName"),
    publishedAt: dateField(item, "publishedAt"),
    updatedAt: stringField(item, "updatedAt"),
  };
}

export function toOwnSummaryFromItem(item: Record<string, unknown>): OwnPostSummary {
  const status = item.status;
  if (status !== "DRAFT" && status !== "PUBLISHED") {
    throw new Error('Post item has an invalid "status"');
  }

  return {
    ...toSummaryFromItem(item),
    status,
    createdAt: stringField(item, "createdAt"),
  };
}

export function toSummary(post: PostRecord): PostSummary {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    authorName: post.authorName,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
  };
}

export function toPublicPost(post: PostRecord): PublicPost {
  return {
    ...toSummary(post),
    content: post.content,
    contentFormat: post.contentFormat,
  };
}

export function toOwnPost(post: PostRecord): OwnPost {
  return {
    ...toPublicPost(post),
    status: post.status,
    createdAt: post.createdAt,
  };
}
