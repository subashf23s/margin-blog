"use client";

import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-3xl flex-col items-start px-5 py-24 sm:px-8 sm:py-32"
    >
      <p className="eyebrow text-rust">Something went wrong</p>
      <h1 className="mt-4 font-display text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl">
        The page could not be printed.
      </h1>
      <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
        The blog API may be unavailable, or the server hit an unexpected error.
        Try again in a moment.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <button
          type="button"
          onClick={reset}
          className="inline-flex cursor-pointer bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
        >
          Try again
        </button>
        <Link href="/" className="eyebrow text-ink-soft hover:text-rust">
          Back to the archive →
        </Link>
      </div>
    </main>
  );
}
