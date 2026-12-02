export type PostStatus = "DRAFT" | "PUBLISHED";

export type ContentFormat = "text" | "html";

/** A blog post as stored in DynamoDB (single-table design). */
export interface PostRecord {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  contentFormat: ContentFormat;
  status: PostStatus;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

/** Authenticated caller resolved from API Gateway JWT claims. */
export interface AuthUser {
  userId: string;
  email: string;
  name: string;
}

/** Shape returned by public list endpoints. */
export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string;
  authorName: string;
  publishedAt: string | null;
  updatedAt: string;
}

/** Shape returned by public detail endpoints. */
export interface PublicPost extends PostSummary {
  content: string;
  contentFormat: ContentFormat;
}

/** Lightweight row used in the author's dashboard. */
export interface OwnPostSummary extends PostSummary {
  status: PostStatus;
  createdAt: string;
}

/** Shape returned to the author, including draft state. */
export interface OwnPost extends PublicPost {
  status: PostStatus;
  createdAt: string;
}

export interface ListResult<T> {
  posts: T[];
  nextCursor: string | null;
}
