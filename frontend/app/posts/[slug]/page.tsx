import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PostBody from "@/components/PostBody";
import { getPost } from "@/lib/content";
import { formatDate, readingTime } from "@/lib/format";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) return { title: "Essay not found" };

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
    },
  };
}

export default function PostPage({ params }: PageProps) {
  return (
    <main id="main">
      <Suspense fallback={<ArticleSkeleton />}>
        <Article params={params} />
      </Suspense>
    </main>
  );
}

async function Article({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <Link
        href="/#archive"
        className="eyebrow text-muted transition-colors hover:text-rust"
      >
        ← All essays
      </Link>

      <header className="mt-8 border-b border-rule pb-8">
        <p className="eyebrow text-rust">{formatDate(post.publishedAt)}</p>
        <h1 className="mt-4 font-display text-4xl leading-[1.05] tracking-[-0.025em] text-ink sm:text-5xl">
          {post.title}
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
          {post.excerpt}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-muted">
          <span>{post.authorName}</span>
          <span aria-hidden="true">·</span>
          <span>{readingTime(post.content, post.contentFormat)}</span>
        </div>
      </header>

      <div className="mt-10">
        <PostBody content={post.content} contentFormat={post.contentFormat} />
      </div>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
        <p className="eyebrow text-muted">Thanks for reading.</p>
        <Link href="/#archive" className="eyebrow text-rust hover:text-rust-deep">
          More essays →
        </Link>
      </footer>
    </article>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8" aria-hidden="true">
      <div className="h-3 w-24 animate-pulse bg-rule/40" />
      <div className="mt-10 h-3 w-28 animate-pulse bg-rule/40" />
      <div className="mt-5 h-12 w-full animate-pulse bg-rule/50" />
      <div className="mt-3 h-12 w-2/3 animate-pulse bg-rule/50" />
      <div className="mt-8 h-4 w-full animate-pulse bg-rule/40" />
      <div className="mt-3 h-4 w-5/6 animate-pulse bg-rule/40" />
    </div>
  );
}
