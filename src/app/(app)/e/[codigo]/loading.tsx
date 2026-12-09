export default function Loading() {
  return (
    <div role="status" aria-label="Carregando" className="animate-pulse space-y-4">
      <div className="h-9 w-56 rounded-md bg-border" />
      {[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-lg bg-surface-alt" />)}
    </div>
  );
}
