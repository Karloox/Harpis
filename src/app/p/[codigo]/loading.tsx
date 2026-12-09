export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8" aria-busy>
      <div className="h-8 w-2/3 animate-pulse rounded bg-surface-alt" />
      <div className="mt-6 space-y-3">
        <div className="h-4 w-full animate-pulse rounded bg-surface-alt" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-surface-alt" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-alt" />
      </div>
    </main>
  );
}
