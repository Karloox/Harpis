import type { LucideIcon } from "lucide-react";

/** A tela inteira está vazia. Bloco vazio dentro de uma tela usa `.empty-note`. */
export function EmptyState({ icon: Icon, children, action }: { icon: LucideIcon; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <Icon aria-hidden className="text-subtle" />
      <p>{children}</p>
      {action}
    </div>
  );
}
