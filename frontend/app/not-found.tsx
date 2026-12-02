import Link from "next/link";

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-3xl flex-col items-start px-5 py-24 sm:px-8 sm:py-32"
    >
      <p className="eyebrow text-rust">404</p>
      <h1 className="mt-4 font-display text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl">
        This page slipped out of the margin.
      </h1>
      <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
        The essay you were looking for may have been moved, unpublished, or
        never written in the first place.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <Link
          href="/"
          className="inline-flex bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
        >
          Back to the archive
        </Link>
        <Link href="/write" className="eyebrow text-ink-soft hover:text-rust">
          Start something new →
        </Link>
      </div>
    </main>
  );
}
