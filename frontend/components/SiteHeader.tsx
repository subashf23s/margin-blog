import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/actions/auth";
import { getSession } from "@/lib/auth";

const navLinkClass =
  "text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-rust";

export default function SiteHeader() {
  return (
    <header className="border-b border-rule/80">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:h-20 sm:px-8">
        <Link
          href="/"
          className="font-display text-[1.65rem] leading-none tracking-[-0.02em] text-ink sm:text-3xl"
        >
          Margin<span className="text-rust">.</span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6" aria-label="Main">
          <Link href="/#archive" className={`${navLinkClass} hidden sm:inline`}>
            Archive
          </Link>
          <Suspense
            fallback={
              <Link href="/login" className={navLinkClass}>
                Sign in
              </Link>
            }
          >
            <HeaderSession />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

async function HeaderSession() {
  const session = await getSession();

  if (!session) {
    return (
      <Link href="/login" className={navLinkClass}>
        Sign in
      </Link>
    );
  }

  return (
    <>
      <Link href="/dashboard" className={navLinkClass}>
        Desk
      </Link>
      <Link
        href="/write"
        className="inline-flex items-center bg-ink px-3.5 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust"
      >
        Write
      </Link>
      <form action={logoutAction}>
        <button type="submit" className={`${navLinkClass} cursor-pointer`}>
          Sign out
        </button>
      </form>
    </>
  );
}
