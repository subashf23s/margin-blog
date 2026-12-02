"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createPost, removePost, updatePost, ApiError } from "@/lib/api";
import { getSession, getToken } from "@/lib/auth";
import { htmlHasContent } from "@/lib/content-html";
import type { EditorState } from "@/lib/types";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function savePostAction(
  _previousState: EditorState,
  formData: FormData,
): Promise<EditorState> {
  const session = await getSession();
  const token = await getToken();
  if (!session || !token) {
    return { error: "Your session expired. Sign in again to keep writing." };
  }

  const title = field(formData, "title");
  const content = field(formData, "content");
  const excerpt = field(formData, "excerpt");
  const slug = field(formData, "slug");
  const status = formData.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  const contentFormat = formData.get("contentFormat") === "html" ? "html" : "text";

  if (!title) return { error: "Give the essay a title." };
  if (contentFormat === "html" ? !htmlHasContent(content) : !content) {
    return { error: "The essay needs some words or an image before it can be saved." };
  }
  if (excerpt.length > 300) return { error: "Keep the excerpt under 300 characters." };

  let saved;
  try {
    saved = slug
      ? await updatePost(token, slug, { title, excerpt, content, contentFormat, status })
      : await createPost(token, {
          title,
          excerpt: excerpt || undefined,
          content,
          contentFormat,
          status,
        });
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    console.error("Save post failed", error);
    return { error: "Could not save the essay. Try again." };
  }

  updateTag("posts");
  redirect(status === "PUBLISHED" ? `/posts/${saved.slug}` : "/dashboard");
}

export async function deletePostAction(
  _previousState: EditorState,
  formData: FormData,
): Promise<EditorState> {
  const token = await getToken();
  if (!token) {
    return { error: "Your session expired. Sign in again." };
  }

  const slug = field(formData, "slug");
  if (!slug) return { error: "Missing post." };

  try {
    await removePost(token, slug);
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    console.error("Delete post failed", error);
    return { error: "Could not delete the essay. Try again." };
  }

  updateTag("posts");
  redirect("/dashboard");
}
