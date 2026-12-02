import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import DeletePostButton from "@/components/DeletePostButton";
import { ApiError, fetchMyPosts } from "@/lib/api";
import { getSession, getToken } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import type { OwnPostSummary } from "@/lib/types";

export const metadata: Metadata = {
  title: "Your desk",
};

export default function DashboardPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard");

  const token = await getToken();
  if (!token) redirect("/login?next=/dashboard");

  let posts: OwnPostSummary[];
  try {
    posts = await fetchMyPosts(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login?next=/dashboard");
    }
    return (
      <div className="border border-rust/30 bg-rust/5 px-6 py-8">
        <p className="eyebrow text-rust">Desk unavailable</p>
        <h1 className="mt-3 font-display text-3xl">Could not load your essays.</h1>
        <p className="mt-3 max-w-xl text-ink-soft">
          {error instanceof ApiError
            ? error.message
            : "Something unexpected happened while loading your desk."}
        </p>
        <Link href="/dashboard" className="eyebrow mt-5 inline-block text-rust">
          Try again →
        </Link>
      </div>
    );
  }

  const published = posts.filter((post) => post.status === "PUBLISHED").length;
  const drafts = posts.length - published;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="eyebrow text-rust">Your desk</p>
          <h1 className="mt-2 font-display text-4xl tracking-[-0.025em] sm:text-5xl">
            Essays &amp; drafts
          </h1>
          <p className="mt-3 text-sm text-muted">
            {session.name}
            {session.email ? ` · ${session.email}` : ""}
          </p>
        </div>
        <Link
          href="/write"
          className="inline-flex bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
        >
          New essay
        </Link>
      </div>

      <div className="mt-5 flex gap-6 text-sm text-muted">
        <span>
          <strong className="font-semibold text-ink">{published}</strong> published
        </span>
        <span>
          <strong className="font-semibold text-ink">{drafts}</strong> in draft
        </span>
      </div>

      {posts.length === 0 ? (
        <div className="mt-10 border border-rule bg-paper-raised px-6 py-12 text-center">
          <p className="eyebrow text-rust">A clean desk</p>
          <h2 className="mt-3 font-display text-3xl">Nothing here yet.</h2>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">
            Start with one sentence. You can keep it private until it feels
            ready.
          </p>
          <Link
            href="/write"
            className="mt-6 inline-flex bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
          >
            Write your first essay
          </Link>
        </div>
      ) : (
        <ul className="mt-8">
          {posts.map((post) => (
            <li
              key={post.slug}
              className="flex flex-col gap-4 border-b border-rule py-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.14em] ${
                      post.status === "PUBLISHED"
                        ? "bg-rust/10 text-rust"
                        : "bg-moss/10 text-moss"
                    }`}
                  >
                    {post.status === "PUBLISHED" ? "Published" : "Draft"}
                  </span>
                  <time
                    dateTime={post.publishedAt ?? post.updatedAt}
                    className="text-xs text-muted"
                  >
                    {post.status === "PUBLISHED"
                      ? formatDate(post.publishedAt)
                      : `Updated ${formatDate(post.updatedAt)}`}
                  </time>
                </div>

                <h2 className="mt-2 truncate font-display text-2xl tracking-[-0.01em]">
                  <Link
                    href={
                      post.status === "PUBLISHED"
                        ? `/posts/${post.slug}`
                        : `/write/${post.slug}`
                    }
                    className="transition-colors hover:text-rust"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-1 max-w-2xl truncate text-sm text-muted">
                  {post.excerpt}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-5">
                <Link
                  href={`/write/${post.slug}`}
                  className="eyebrow text-ink-soft transition-colors hover:text-rust"
                >
                  Edit
                </Link>
                <DeletePostButton slug={post.slug} title={post.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-3 w-20 animate-pulse bg-rule/40" />
      <div className="mt-4 h-10 w-72 animate-pulse bg-rule/50" />
      <div className="mt-10 space-y-6">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center justify-between border-b border-rule py-6">
            <div className="w-2/3">
              <div className="h-3 w-24 animate-pulse bg-rule/40" />
              <div className="mt-3 h-6 w-1/2 animate-pulse bg-rule/50" />
              <div className="mt-3 h-3 w-3/4 animate-pulse bg-rule/40" />
            </div>
            <div className="h-3 w-16 animate-pulse bg-rule/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
