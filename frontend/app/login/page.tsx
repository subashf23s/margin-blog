import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in",
};

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

export default function LoginPage({ searchParams }: PageProps) {
  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <section>
          <p className="eyebrow flex items-center gap-3 text-rust">
            <span className="h-px w-8 bg-rust/60" aria-hidden="true" />
            Members&apos; entrance
          </p>
          <h1 className="mt-6 font-display text-4xl leading-[1.02] tracking-[-0.025em] sm:text-5xl">
            Write in the <span className="italic text-rust">margin</span>.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            Sign in to publish essays, keep private drafts, and revise at your
            own pace. Readers never need an account.
          </p>

          <ul className="mt-8 space-y-4 border-t border-rule pt-6">
            {[
              "Draft privately, publish when it is ready.",
              "Your byline, your words, no feed to chase.",
              "Edit or unpublish at any time.",
            ].map((item) => (
              <li key={item} className="flex gap-3 text-sm leading-relaxed text-ink-soft">
                <span className="mt-2 h-1 w-4 shrink-0 bg-rust/60" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <Suspense fallback={<LoginSkeleton />}>
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginGate({ searchParams }: PageProps) {
  const session = await getSession();
  if (session) redirect("/dashboard");

  const params = await searchParams;
  const requested = params.next;
  const nextPath =
    typeof requested === "string" &&
    requested.startsWith("/") &&
    !requested.startsWith("//")
      ? requested
      : "/dashboard";

  return <LoginForm nextPath={nextPath} />;
}

function LoginSkeleton() {
  return (
    <div
      className="h-[26rem] animate-pulse border border-rule bg-paper-raised"
      aria-hidden="true"
    />
  );
}
