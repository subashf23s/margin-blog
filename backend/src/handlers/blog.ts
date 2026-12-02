import { AppError, badRequest } from "../lib/errors.ts";
import {
  createPost,
  deletePost,
  getOwnPost,
  getPublicPost,
  listAuthorPosts,
  listPublishedPosts,
  updatePost,
} from "../lib/posts.ts";
import { json, noContent, publicJson } from "../lib/response.ts";
import type { AuthUser } from "../types/index.ts";
import { createUpload, parseUploadInput } from "../lib/images.ts";
import { parseCreateInput, parseLimit, parseUpdateInput } from "../lib/validation.ts";

interface JwtAuthorizer {
  jwt?: {
    claims?: Record<string, unknown>;
  };
}

interface HttpEvent {
  routeKey: string;
  rawPath: string;
  pathParameters?: Record<string, string | undefined> | null;
  queryStringParameters?: Record<string, string | undefined> | null;
  body?: string | null;
  requestContext: {
    requestId?: string;
    authorizer?: JwtAuthorizer;
    http?: { method?: string };
  };
}

function claimsOf(event: HttpEvent): Record<string, unknown> {
  return event.requestContext.authorizer?.jwt?.claims ?? {};
}

function requireUser(event: HttpEvent): AuthUser {
  const claims = claimsOf(event);
  const userId = claims.sub;
  if (typeof userId !== "string" || !userId) {
    throw new AppError(401, "Authentication required", "UNAUTHORIZED");
  }

  const email = typeof claims.email === "string" ? claims.email : "";
  const claimName = typeof claims.name === "string" ? claims.name.trim() : "";
  const name = claimName || email.split("@")[0] || "Anonymous";

  return { userId, email, name };
}

function parseBody(event: HttpEvent): unknown {
  if (!event.body) throw badRequest("Request body is required");
  try {
    return JSON.parse(event.body);
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
}

function slugParam(event: HttpEvent): string {
  const slug = event.pathParameters?.slug;
  if (!slug) throw badRequest("Missing post slug");
  return slug;
}

const health = () => publicJson(200, { ok: true });

async function listPosts(event: HttpEvent) {
  const limit = parseLimit(event.queryStringParameters?.limit);
  const cursor = event.queryStringParameters?.cursor;
  const result = await listPublishedPosts(limit, cursor);
  return publicJson(200, result);
}

async function readPost(event: HttpEvent) {
  const post = await getPublicPost(slugParam(event));
  return publicJson(200, { post });
}

async function create(event: HttpEvent) {
  const input = parseCreateInput(parseBody(event));
  const post = await createPost(input, requireUser(event));
  return json(201, { post });
}

async function update(event: HttpEvent) {
  const input = parseUpdateInput(parseBody(event));
  const post = await updatePost(slugParam(event), input, requireUser(event));
  return json(200, { post });
}

async function remove(event: HttpEvent) {
  await deletePost(slugParam(event), requireUser(event));
  return noContent();
}

async function listMine(event: HttpEvent) {
  const user = requireUser(event);
  const limit = parseLimit(event.queryStringParameters?.limit);
  const cursor = event.queryStringParameters?.cursor;
  const result = await listAuthorPosts(user.userId, limit, cursor);
  return json(200, result);
}

async function readMine(event: HttpEvent) {
  const user = requireUser(event);
  const post = await getOwnPost(slugParam(event), user.userId);
  return json(200, { post });
}

async function createUploadSlot(event: HttpEvent) {
  const user = requireUser(event);
  const input = parseUploadInput(parseBody(event));
  const upload = await createUpload(user.userId, input);
  return json(201, { upload });
}

export async function handler(event: HttpEvent) {
  try {
    switch (event.routeKey) {
      case "GET /health":
        return health();
      case "GET /posts":
        return await listPosts(event);
      case "POST /posts":
        return await create(event);
      case "GET /posts/{slug}":
        return await readPost(event);
      case "PUT /posts/{slug}":
        return await update(event);
      case "DELETE /posts/{slug}":
        return await remove(event);
      case "GET /me/posts":
        return await listMine(event);
      case "GET /me/posts/{slug}":
        return await readMine(event);
      case "POST /uploads":
        return await createUploadSlot(event);
      default:
        return json(404, { error: { code: "NOT_FOUND", message: "Route not found" } });
    }
  } catch (error) {
    if (error instanceof AppError) {
      return json(error.status, { error: { code: error.code, message: error.message } });
    }

    console.error("Unhandled API error", {
      requestId: event.requestContext.requestId,
      routeKey: event.routeKey,
      error: error instanceof Error ? error.message : String(error),
    });
    return json(500, {
      error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
    });
  }
}
