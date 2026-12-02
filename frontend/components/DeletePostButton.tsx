"use client";

import { useActionState } from "react";
import { deletePostAction } from "@/actions/posts";
import type { EditorState } from "@/lib/types";

export default function DeletePostButton({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [state, formAction, pending] = useActionState<EditorState, FormData>(
    deletePostAction,
    {},
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        disabled={pending}
        className="eyebrow cursor-pointer text-muted transition-colors hover:text-rust disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {state.error ? (
        <span role="alert" className="max-w-[12rem] text-right text-xs text-rust-deep">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}
