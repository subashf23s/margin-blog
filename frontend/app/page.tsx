import Link from "next/link";
import { Suspense } from "react";
import { getPublishedPosts } from "@/lib/content";
import { isApiConfigured } from "@/lib/api";
import { formatDate } from "@/lib/format";

export default function HomePage() {
  return (
    <main id="main">
      <section className="border-b border-rule">
        <div className="mx-auto w-full max-w-5xl px-5 pb-14 pt-14 sm:px-8 sm:pb-20 sm:pt-20">
          <p className="eyebrow flex items-center gap-3 text-rust">
            <span className="h-px w-8 bg-rust/60" aria-hidden="true" />
            Essays &amp; notes · est. 2026
          </p>

          <h1 className="mt-6 max-w-3xl font-display text-[2.9rem] leading-[0.98] tracking-[-0.03em] text-ink sm:text-6xl lg:text-7xl">
            Writing worth <span className="italic text-rust">slowing down</span> for.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            Margin is a small journal about attention, craft, and the ideas we
            return to. Long-form essays, kept deliberately quiet.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="#archive"
              className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
            >
              Read the archive
              <span aria-hidden="true">↓</span>
            </Link>
            <Link
              href="/write"
              className="eyebrow border-b border-ink/30 pb-1 text-ink-soft transition-colors hover:border-rust hover:text-rust"
            >
              Start writing →
            </Link>
          </div>
        </div>
      </section>

      <section
        id="archive"
        className="mx-auto w-full max-w-5xl scroll-mt-8 px-5 py-14 sm:px-8 sm:py-20"
      >
        <Suspense fallback={<ArchiveSkeleton />}>
          <Archive />
        </Suspense>
      </section>
    </main>
  );
}

async function Archive() {
  if (!isApiConfigured()) {
    return <SetupNotice />;
  }

  const posts = await getPublishedPosts();

  if (posts.length === 0) {
    return (
      <div className="border border-rule bg-paper-raised px-6 py-12 text-center sm:px-10">
        <p className="eyebrow text-rust">The archive is empty</p>
        <h2 className="mt-3 font-display text-3xl tracking-[-0.02em]">
          No essays have been published yet.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-ink-soft">
          The first page is the hardest one. Sign in and put something down.
        </p>
        <Link
          href="/write"
          className="mt-6 inline-flex bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
        >
          Write the first essay
        </Link>
      </div>
    );
  }

  const featured = posts[0];
  const rest = posts.slice(1);

  return (
    <>
      <div className="flex items-end justify-between border-b border-ink pb-3">
        <h2 className="font-display text-3xl tracking-[-0.02em]">The archive</h2>
        <p className="eyebrow text-muted">
          {posts.length} {posts.length === 1 ? "essay" : "essays"}
        </p>
      </div>

      <article className="border-b border-rule py-10 sm:py-12">
        <div className="grid gap-6 md:grid-cols-[10rem_1fr] md:gap-10">
          <div>
            <p className="eyebrow text-rust">Latest essay</p>
            <time
              dateTime={featured.publishedAt ?? undefined}
              className="mt-3 block text-sm text-muted"
            >
              {formatDate(featured.publishedAt)}
            </time>
          </div>

          <div>
            <Link href={`/posts/${featured.slug}`} className="group block">
              <h3 className="font-display text-3xl leading-[1.08] tracking-[-0.02em] transition-colors group-hover:text-rust sm:text-4xl">
                {featured.title}
              </h3>
            </Link>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
              {featured.excerpt}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <span className="eyebrow text-muted">{featured.authorName}</span>
              <Link
                href={`/posts/${featured.slug}`}
                className="eyebrow text-rust hover:text-rust-deep"
              >
                Read essay →
              </Link>
            </div>
          </div>
        </div>
      </article>

      <ol>
        {rest.map((post, index) => (
          <li key={post.slug} className="border-b border-rule">
            <Link
              href={`/posts/${post.slug}`}
              className="group grid gap-3 py-7 sm:grid-cols-[10rem_1fr] sm:gap-10"
            >
              <div className="flex items-baseline gap-3 sm:block">
                <span className="eyebrow text-rust">
                  {String(index + 2).padStart(2, "0")}
                </span>
                <time
                  dateTime={post.publishedAt ?? undefined}
                  className="mt-0 block text-sm text-muted sm:mt-3"
                >
                  {formatDate(post.publishedAt)}
                </time>
              </div>

              <div>
                <h3 className="font-display text-2xl leading-tight tracking-[-0.01em] transition-colors group-hover:text-rust">
                  {post.title}
                </h3>
                <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
                  {post.excerpt}
                </p>
                <p className="mt-3 eyebrow text-muted">{post.authorName}</p>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}

function SetupNotice() {
  return (
    <div className="border border-dashed border-rust/50 bg-paper-raised px-6 py-10 sm:px-10">
      <p className="eyebrow text-rust">Almost there</p>
      <h2 className="mt-3 font-display text-3xl tracking-[-0.02em]">
        Connect the frontend to the API.
      </h2>
      <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
        Deploy the backend stack, then add <code className="rounded bg-rule/40 px-1.5 py-0.5 text-sm">API_URL</code>,{" "}
        <code className="rounded bg-rule/40 px-1.5 py-0.5 text-sm">COGNITO_REGION</code>, and{" "}
        <code className="rounded bg-rule/40 px-1.5 py-0.5 text-sm">COGNITO_CLIENT_ID</code> to{" "}
        <code className="rounded bg-rule/40 px-1.5 py-0.5 text-sm">frontend/.env.local</code>. The
        README walks through it.
      </p>
    </div>
  );
}

function ArchiveSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex items-end justify-between border-b border-ink pb-3">
        <div className="h-8 w-40 animate-pulse bg-rule/50" />
        <div className="h-3 w-16 animate-pulse bg-rule/40" />
      </div>
      {[0, 1, 2].map((row) => (
        <div key={row} className="border-b border-rule py-8">
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr] sm:gap-10">
            <div className="h-3 w-20 animate-pulse bg-rule/40" />
            <div>
              <div className="h-7 w-3/4 animate-pulse bg-rule/50" />
              <div className="mt-4 h-4 w-full animate-pulse bg-rule/40" />
              <div className="mt-2 h-4 w-2/3 animate-pulse bg-rule/40" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
