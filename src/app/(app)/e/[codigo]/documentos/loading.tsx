export default function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-3">
      <span className="sr-only">Carregando…</span>
      <div className="h-9 w-48 rounded-md bg-surface-alt" />
      <div className="h-40 rounded-lg bg-surface-alt" />
    </div>
  );
}
