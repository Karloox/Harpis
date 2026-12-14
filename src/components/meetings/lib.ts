// Pure helpers for the meeting screens. No imports, so `node --test` can load it.

export type Status = "scheduled" | "in_progress" | "done";
export type AgendaItem = { text: string; level: number };
export type Decision = { id: string; text: string; position: number; created_by: string; created_at: string };
export type Step = {
  id: string;
  text: string;
  assignee_id: string | null;
  due_date: string | null;
  decision_id: string | null;
  position: number;
  task_id: string | null;
};
export type Member = { id: string; name: string; avatarUrl?: string | null };

/** One unsaved change. Each one is saved, retried and backed up on its own. */
export type Op =
  | { kind: "title"; value: string }
  | { kind: "agenda"; value: AgendaItem[] }
  | { kind: "decision"; row: Pick<Decision, "id" | "text" | "position"> }
  | { kind: "step"; row: Omit<Step, "task_id"> };

export const opKey = (op: Op) => ("row" in op ? `${op.kind}:${op.row.id}` : op.kind);

/** Why this change cannot be saved yet (mirrors the database checks), or null. */
export function problem(op: Op): string | null {
  if (op.kind === "title") return between(op.value, 2, 120, "O título");
  if (op.kind === "decision") return between(op.row.text, 2, 500, "A decisão");
  if (op.kind === "step") return between(op.row.text, 3, 140, "O próximo passo");
  return null;
}

function between(text: string, min: number, max: number, what: string) {
  const n = [...text.trim()].length;
  return n < min || n > max ? `${what} precisa ter de ${min} a ${max} caracteres.` : null;
}

/** RN-010: first thing still missing before a next step can become a task. */
export function missing(step: Pick<Step, "text" | "assignee_id" | "due_date">): "text" | "assignee" | "due" | null {
  if (step.text.trim().length < 3) return "text";
  if (!step.assignee_id) return "assignee";
  return step.due_date ? null : "due";
}

export const MISSING_MESSAGE = {
  text: "Descreva o que precisa ser feito para criar a tarefa",
  assignee: "Escolha um responsável para criar a tarefa",
  due: "Escolha um prazo para criar a tarefa",
};

/** Server rows win, except the ones being edited here (`keep`). */
export function mergeRows<T extends { id: string; position: number }>(server: T[], local: T[], keep: (id: string) => boolean) {
  const mine = new Map(local.filter((r) => keep(r.id)).map((r) => [r.id, r]));
  const rows = server.map((r) => mine.get(r.id) ?? r);
  for (const r of mine.values()) if (!server.some((s) => s.id === r.id)) rows.push(r);
  return rows.sort((a, b) => a.position - b.position);
}

/** "YYYY-MM-DDTHH:mm" as read on a clock in `timeZone`. */
export function wallClock(date: Date | string, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "short" })
    .format(new Date(date))
    .replace(" ", "T");
}

/** Inverse of wallClock: the instant (ISO) when clocks in `timeZone` show `local`. */
export function zonedToUtc(local: string, timeZone: string) {
  const wanted = Date.parse(`${local}Z`);
  const offset = (t: number) => Date.parse(`${wallClock(new Date(t), timeZone)}Z`) - t;
  // Second pass fixes guesses that fall on the other side of a DST change.
  return new Date(wanted - offset(wanted - offset(wanted))).toISOString();
}

export function addDays(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
}

const weekday = (day: string) => new Date(day).getUTCDay(); // 0 = Sunday

export const nextMonday = (day: string) => addDays(day, (8 - weekday(day)) % 7 || 7);

/** T-13 groups for today and later. Weeks end on Sunday. */
export function upcomingGroup(day: string, today: string): "Hoje" | "Esta semana" | "Próximas" {
  if (day === today) return "Hoje";
  return day <= addDays(today, (7 - weekday(today)) % 7) ? "Esta semana" : "Próximas";
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
