import { CalendarClock, Diamond, FileText, Pencil } from "lucide-react";
import Link from "@/components/ws-link";

const ICONS = { meeting: CalendarClock, decision: Diamond, document: FileText, manual: Pencil };

/** RN-013: every task shows where it came from. Pass no href when the origin was deleted or is manual. */
export function OriginChip({ type, label, href }: {
  type: keyof typeof ICONS;
  label: string;
  href?: string;
}) {
  const Icon = ICONS[type];
  const content = (
    <>
      <Icon size={12} aria-hidden />
      <span className="truncate">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className="badge max-w-full bg-primary-soft text-primary">{content}</Link>
  ) : (
    <span className="badge max-w-full bg-surface-alt text-muted">{content}</span>
  );
}
