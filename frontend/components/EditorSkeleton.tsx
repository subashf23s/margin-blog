export default function EditorSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8" aria-hidden="true">
      <div className="h-3 w-24 animate-pulse bg-rule/40" />
      <div className="mt-4 h-9 w-64 animate-pulse bg-rule/50" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-6">
          <div className="h-12 w-full animate-pulse bg-rule/40" />
          <div className="h-24 w-full animate-pulse bg-rule/40" />
          <div className="h-80 w-full animate-pulse bg-rule/40" />
        </div>
        <div className="h-56 animate-pulse bg-rule/30" />
      </div>
    </div>
  );
}
