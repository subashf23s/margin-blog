import Link from "next/link";
import { cacheLife } from "next/cache";

export default function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-rule">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href="/" className="font-display text-2xl tracking-[-0.02em]">
            Margin<span className="text-rust">.</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            A small journal about attention, craft, and the ideas we return to.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-muted">
          <Link href="/#archive" className="transition-colors hover:text-rust">
            Archive
          </Link>
          <Link href="/write" className="transition-colors hover:text-rust">
            Write
          </Link>
          <span className="normal-case tracking-normal text-muted">
            Next.js + AWS SAM · <FooterYear />
          </span>
        </div>
      </div>
    </footer>
  );
}

async function FooterYear() {
  "use cache";
  cacheLife("weeks");
  return <>{new Date().getFullYear()}</>;
}

