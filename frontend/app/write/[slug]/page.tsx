import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import EditorSkeleton from "@/components/EditorSkeleton";
import PostEditor from "@/components/PostEditor";
import { ApiError, fetchMyPost } from "@/lib/api";
import { getSession, getToken } from "@/lib/auth";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Edit ${slug}` };
}

export default function EditPostPage({ params }: PageProps) {
  return (
    <main id="main">
      <Suspense fallback={<EditorSkeleton />}>
        <EditPostGate params={params} />
      </Suspense>
    </main>
  );
}

async function EditPostGate({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    const { slug } = await params;
    redirect(`/login?next=/write/${encodeURIComponent(slug)}`);
  }

  const token = await getToken();
  if (!token) redirect("/login?next=/dashboard");

  const { slug } = await params;

  let post;
  try {
    post = await fetchMyPost(slug, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/login?next=/write/${encodeURIComponent(slug)}`);
    }
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-20 sm:px-8">
        <p className="eyebrow text-rust">Could not load the essay</p>
        <h1 className="mt-3 font-display text-3xl">The desk is unavailable right now.</h1>
        <p className="mt-4 text-ink-soft">
          {error instanceof ApiError
            ? error.message
            : "Something unexpected happened while loading this draft."}
        </p>
      </div>
    );
  }

  if (!post) notFound();

  return (
    <PostEditor
      mode="edit"
      initial={{
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        content: post.content,
        contentFormat: post.contentFormat,
        status: post.status,
      }}
    />
  );
}
