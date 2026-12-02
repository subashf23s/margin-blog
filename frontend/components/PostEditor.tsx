"use client";

import Link from "next/link";
import { useActionState } from "react";
import { savePostAction } from "@/actions/posts";
import type { EditorState, PostStatus } from "@/lib/types";

export interface EditorInitial {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  status: PostStatus;
}

interface Props {
  mode: "create" | "edit";
  initial?: EditorInitial;
}

export default function PostEditor({ mode, initial }: Props) {
  const [state, formAction, pending] = useActionState<EditorState, FormData>(
    savePostAction,
    {},
  );

  const wasPublished = initial?.status === "PUBLISHED";

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="eyebrow text-rust">{mode === "create" ? "New essay" : "Editing"}</p>
          <h1 className="mt-2 font-display text-3xl tracking-[-0.02em] sm:text-4xl">
            {mode === "create" ? "Start a new page" : "Return to the page"}
          </h1>
        </div>
        <Link href="/dashboard" className="eyebrow text-muted transition-colors hover:text-rust">
          ← Back to your desk
        </Link>
      </div>

      {state.error ? (
        <p
          role="alert"
          className="mt-6 border border-rust/30 bg-rust/5 px-4 py-3 text-sm text-rust-deep"
        >
          {state.error}
        </p>
      ) : null}

      <form action={formAction} className="mt-8 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-7">
          <label className="block">
            <span className="eyebrow text-muted">Title</span>
            <input
              name="title"
              defaultValue={initial?.title}
              required
              maxLength={200}
              placeholder="A title that earns the click"
              className="mt-2 w-full border-0 border-b border-rule bg-transparent pb-3 font-display text-3xl leading-tight tracking-[-0.02em] placeholder:text-muted/50 focus:border-rust focus:outline-none sm:text-4xl"
            />
          </label>

          <label className="block">
            <span className="eyebrow text-muted">
              Excerpt <span className="normal-case tracking-normal">(optional)</span>
            </span>
            <textarea
              name="excerpt"
              defaultValue={initial?.excerpt}
              maxLength={300}
              rows={2}
              placeholder="One or two lines that invite the reader in. Left empty, we will pull the opening from the essay."
              className="mt-2 w-full resize-y border border-rule bg-paper-raised px-4 py-3 text-[0.95rem] leading-relaxed text-ink placeholder:text-muted focus:border-rust focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="eyebrow text-muted">Essay</span>
            <textarea
              name="content"
              defaultValue={initial?.content}
              required
              rows={20}
              placeholder="Write the first sentence badly. Fix it later."
              className="mt-2 w-full resize-y border border-rule bg-paper-raised px-4 py-4 font-display text-lg leading-relaxed text-ink placeholder:text-muted focus:border-rust focus:outline-none"
            />
            <span className="mt-2 block text-xs leading-relaxed text-muted">
              Light markdown is supported: <code>## Heading</code>,{" "}
              <code>&gt; quote</code>, <code>- list</code>, <code>1. list</code>.
            </span>
          </label>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-8 lg:self-start">
          <div className="border border-rule bg-paper-raised p-5">
            <p className="eyebrow text-muted">Publishing</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              {wasPublished
                ? "This essay is live. Updates appear on the site as soon as you save. Moving it to drafts removes it from the archive."
                : "Drafts stay private to you. Publishing puts the essay in the archive under your byline."}
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="submit"
                name="status"
                value="PUBLISHED"
                disabled={pending}
                className="cursor-pointer bg-ink px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Saving…" : wasPublished ? "Update essay" : "Publish essay"}
              </button>
              <button
                type="submit"
                name="status"
                value="DRAFT"
                disabled={pending}
                className="cursor-pointer border border-ink/20 px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-soft transition-colors hover:border-rust hover:text-rust disabled:cursor-not-allowed disabled:opacity-60"
              >
                {wasPublished ? "Move to drafts" : "Save draft"}
              </button>
            </div>
          </div>

          <div className="border border-rule/70 p-5">
            <p className="eyebrow text-muted">A small reminder</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              The best draft is a finished one. You can publish today and revise
              tomorrow.
            </p>
          </div>
        </aside>

        <input type="hidden" name="slug" value={initial?.slug ?? ""} />
      </form>
    </div>
  );
}
