/** RN-020. Shape and text, not colour alone. */
export function StatusBadge({ status, version, withLabel }: { status: string; version: string; withLabel?: boolean }) {
  const published = status === "published";
  const label = published ? "Publicado" : "Rascunho";
  return (
    <span className={`badge whitespace-nowrap ${published ? "bg-success-soft text-success" : "bg-warning-soft text-warning"}`} title={label}>
      <span aria-hidden>{published ? "●" : "○"}</span>
      {withLabel ? label : <span className="sr-only">{label}</span>} {version}
    </span>
  );
}
