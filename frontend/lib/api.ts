import type {
  ContentFormat,
  OwnPost,
  OwnPostSummary,
  PostList,
  PostStatus,
  PostSummary,
  PublicPost,
  UploadSlot,
} from "./types";

const TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function isApiConfigured(): boolean {
  return Boolean(process.env.API_URL);
}

function baseUrl(): string {
  const url = process.env.API_URL;
  if (!url) {
    throw new ApiError(503, "The blog API is not configured. Set API_URL in frontend/.env.local.", "API_NOT_CONFIGURED");
  }
  return url.replace(/\/+$/, "");
}

interface RequestOptions {
  method?: string;
  token?: string;
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiError(
      503,
      "The blog API is unreachable. Check that it is deployed and that API_URL is correct.",
      "API_UNREACHABLE",
    );
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let code = "API_ERROR";
    try {
      const body = (await response.json()) as { error?: { message?: string; code?: string } };
      if (body.error?.message) message = body.error.message;
      if (body.error?.code) code = body.error.code;
    } catch {
      // Keep the status-based fallback message.
    }
    throw new ApiError(response.status, message, code);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function fetchPublishedPosts(): Promise<PostSummary[]> {
  const result = await request<PostList<PostSummary>>("/posts?limit=30");
  return result.posts;
}

export async function fetchPost(slug: string): Promise<PublicPost | null> {
  try {
    const result = await request<{ post: PublicPost }>(`/posts/${encodeURIComponent(slug)}`);
    return result.post;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function fetchMyPosts(token: string): Promise<OwnPostSummary[]> {
  const result = await request<PostList<OwnPostSummary>>("/me/posts?limit=50", { token });
  return result.posts;
}

export async function fetchMyPost(slug: string, token: string): Promise<OwnPost | null> {
  try {
    const result = await request<{ post: OwnPost }>(`/me/posts/${encodeURIComponent(slug)}`, {
      token,
    });
    return result.post;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}

export interface SavePostInput {
  title: string;
  excerpt?: string;
  content: string;
  contentFormat: ContentFormat;
  status: PostStatus;
}

export async function createPost(token: string, input: SavePostInput): Promise<OwnPost> {
  const result = await request<{ post: OwnPost }>("/posts", {
    method: "POST",
    token,
    body: input,
  });
  return result.post;
}

export async function updatePost(
  token: string,
  slug: string,
  input: Partial<SavePostInput>,
): Promise<OwnPost> {
  const result = await request<{ post: OwnPost }>(`/posts/${encodeURIComponent(slug)}`, {
    method: "PUT",
    token,
    body: input,
  });
  return result.post;
}

export async function removePost(token: string, slug: string): Promise<void> {
  await request<void>(`/posts/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    token,
  });
}

export interface UploadRequest {
  filename: string;
  contentType: string;
  size: number;
}

export async function createUploadSlot(
  token: string,
  input: UploadRequest,
): Promise<UploadSlot> {
  const result = await request<{ upload: UploadSlot }>("/uploads", {
    method: "POST",
    token,
    body: input,
  });
  return result.upload;
}
