import type { ContentFormat, PostStatus } from "../types/index.ts";
import { badRequest } from "./errors.ts";

export interface CreatePostInput {
  title: string;
  content: string;
  contentFormat: ContentFormat;
  excerpt?: string;
  status: PostStatus;
}

export interface UpdatePostInput {
  title?: string;
  content?: string;
  contentFormat?: ContentFormat;
  excerpt?: string;
  status?: PostStatus;
}

const MAX_TITLE = 200;
const MAX_EXCERPT = 300;
const MAX_CONTENT_CHARS = 200_000;
const MAX_CONTENT_BYTES = 200_000;

function asRecord(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw badRequest("Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
}

function optionalString(value: unknown, field: string, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw badRequest(`${field} must be a string`);
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw badRequest(`${field} must be ${maxLength} characters or fewer`);
  }
  return trimmed;
}

function requiredString(value: unknown, field: string, maxLength: number): string {
  const result = optionalString(value, field, maxLength);
  if (!result) throw badRequest(`${field} is required`);
  return result;
}

function contentString(value: unknown, emptyMessage = "content is required"): string {
  const content = optionalString(value, "content", MAX_CONTENT_CHARS);
  if (!content) throw badRequest(emptyMessage);
  if (Buffer.byteLength(content, "utf8") > MAX_CONTENT_BYTES) {
    throw badRequest(`content must be ${MAX_CONTENT_BYTES / 1000} KB or smaller`);
  }
  return content;
}

function parseStatus(value: unknown, fallback: PostStatus): PostStatus {
  if (value === undefined) return fallback;
  if (value === "DRAFT" || value === "PUBLISHED") return value;
  throw badRequest("status must be DRAFT or PUBLISHED");
}

export function parseContentFormat(value: unknown, fallback: ContentFormat): ContentFormat {
  if (value === undefined) return fallback;
  if (value === "text" || value === "html") return value;
  throw badRequest("contentFormat must be text or html");
}

export function parseCreateInput(raw: unknown): CreatePostInput {
  const body = asRecord(raw);
  return {
    title: requiredString(body.title, "title", MAX_TITLE),
    content: contentString(body.content),
    contentFormat: parseContentFormat(body.contentFormat, "text"),
    excerpt: optionalString(body.excerpt, "excerpt", MAX_EXCERPT),
    status: parseStatus(body.status, "DRAFT"),
  };
}

export function parseUpdateInput(raw: unknown): UpdatePostInput {
  const body = asRecord(raw);
  const input: UpdatePostInput = {
    title: optionalString(body.title, "title", MAX_TITLE),
    content: body.content === undefined ? undefined : contentString(body.content, "content cannot be empty"),
    excerpt: optionalString(body.excerpt, "excerpt", MAX_EXCERPT),
  };

  if (body.contentFormat !== undefined) {
    if (body.content === undefined) {
      throw badRequest("contentFormat requires content");
    }
    input.contentFormat = parseContentFormat(body.contentFormat, "text");
  }

  if (body.status !== undefined) {
    input.status = parseStatus(body.status, "DRAFT");
  }

  if (input.title !== undefined && !input.title) {
    throw badRequest("title cannot be empty");
  }
  if (input.content !== undefined && !input.content) {
    throw badRequest("content cannot be empty");
  }

  const changed =
    input.title !== undefined ||
    input.content !== undefined ||
    input.excerpt !== undefined ||
    input.status !== undefined;

  if (!changed) {
    throw badRequest("Provide at least one field to update");
  }

  return input;
}

export function parseLimit(value: string | undefined): number {
  if (value === undefined) return 10;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw badRequest("limit must be an integer between 1 and 50");
  }
  return limit;
}
