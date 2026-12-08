const COLORS = [
  "bg-primary-soft text-primary",
  "bg-success-soft text-success",
  "bg-warning-soft text-warning",
  "bg-danger-soft text-danger",
  "bg-info-soft text-info",
];

export type Member = { id: string; name: string; avatarUrl: string | null };

export function Avatar({ member }: { member: Member }) {
  const words = member.name.trim().split(/\s+/);
  const initials = (words[0].slice(0, 1) + (words.length > 1 ? words.at(-1)!.slice(0, 1) : "")).toUpperCase();
  const color = COLORS[[...member.name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <span
      title={member.name}
      role="img"
      aria-label={member.name}
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-cover bg-center text-[10px] font-semibold ${color}`}
      style={member.avatarUrl ? { backgroundImage: `url(${JSON.stringify(member.avatarUrl)})` } : undefined}
    >
      {!member.avatarUrl && initials}
    </span>
  );
}
