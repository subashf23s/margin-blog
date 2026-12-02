import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import EditorSkeleton from "@/components/EditorSkeleton";
import PostEditor from "@/components/PostEditor";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Write",
};

export default function NewPostPage() {
  return (
    <main id="main">
      <Suspense fallback={<EditorSkeleton />}>
        <NewPostGate />
      </Suspense>
    </main>
  );
}

async function NewPostGate() {
  const session = await getSession();
  if (!session) redirect("/login?next=/write");

  return <PostEditor mode="create" />;
}
