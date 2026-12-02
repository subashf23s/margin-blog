export type PostStatus = "DRAFT" | "PUBLISHED";

export type ContentFormat = "text" | "html";

export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string;
  authorName: string;
  publishedAt: string | null;
  updatedAt: string;
}

export interface PublicPost extends PostSummary {
  content: string;
  contentFormat: ContentFormat;
}

export interface OwnPostSummary extends PostSummary {
  status: PostStatus;
  createdAt: string;
}

export interface OwnPost extends PublicPost {
  status: PostStatus;
  createdAt: string;
}

export interface PostList<T> {
  posts: T[];
  nextCursor: string | null;
}

export interface Session {
  userId: string;
  email: string;
  name: string;
  exp: number;
}

export interface EditorState {
  error?: string;
}

export interface UploadSlot {
  url: string;
  fields: Record<string, string>;
  key: string;
  publicUrl: string;
  maxBytes: number;
  expiresIn: number;
}
