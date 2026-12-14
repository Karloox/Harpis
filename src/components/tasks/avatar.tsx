import { Avatar as Picture } from "@/components/shell/avatar";

export type Member = { id: string; name: string; avatarUrl?: string | null };

/** O mesmo avatar das outras telas, com o nome para quem não o vê ao lado. */
export function Avatar({ member }: { member: Member }) {
  return (
    <span title={member.name} role="img" aria-label={member.name} className="inline-flex shrink-0">
      <Picture name={member.name} url={member.avatarUrl} size={24} />
    </span>
  );
}
