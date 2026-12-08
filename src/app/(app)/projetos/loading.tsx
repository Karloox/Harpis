// The Suspense boundary Cache Components requires for the per-request data below.
export default function Loading() {
  return (
    <div role="status" aria-label="Carregando" className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => <div key={i} className="card h-40 bg-surface-alt" />)}
    </div>
  );
}
