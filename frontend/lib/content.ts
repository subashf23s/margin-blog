import { cacheLife, cacheTag } from "next/cache";
import { fetchPost, fetchPublishedPosts } from "./api";
import type { PostSummary, PublicPost } from "./types";

/**
 * Public content is cached for the static shell and invalidated with
 * updateTag("posts") from server actions after a write.
 */
export async function getPublishedPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");
  return fetchPublishedPosts();
}

export async function getPost(slug: string): Promise<PublicPost | null> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");
  return fetchPost(slug);
}
