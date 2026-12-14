import { Check, Circle, CircleDot } from "lucide-react";
import { Avatar } from "@/components/shell/avatar";
import type { Member, Status } from "./lib";

const STATUS = {
  scheduled: { label: "Agendada", Icon: Circle, className: "bg-surface-alt text-muted" },
  in_progress: { label: "Em andamento", Icon: CircleDot, className: "bg-info-soft text-info" },
  done: { label: "Concluída", Icon: Check, className: "bg-success-soft text-success" },
};

export const STATUS_LABELS = Object.entries(STATUS).map(([value, s]) => ({ value: value as Status, label: s.label }));

export function StatusBadge({ status }: { status: Status }) {
  const { label, Icon, className } = STATUS[status];
  return (
    <span className={`badge shrink-0 ${className}`}>
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
}

export function Avatars({ people }: { people: Member[] }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`Participantes: ${people.map((p) => p.name).join(", ") || "nenhum"}`}>
      {people.map((p) => (
        <span key={p.id} title={p.name} className="inline-flex">
          <Avatar name={p.name} url={p.avatarUrl} size={24} />
        </span>
      ))}
    </span>
  );
}
