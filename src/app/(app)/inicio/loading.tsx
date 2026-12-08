export default function Loading() {
  return (
    <div role="status" aria-label="Carregando" className="animate-pulse">
      <div className="mb-6 h-9 w-64 rounded-md bg-border" />
      <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        {[0, 1].map((col) => (
          <div key={col} className="space-y-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-lg bg-surface-alt" />)}
          </div>
        ))}
      </div>
    </div>
  );
}
