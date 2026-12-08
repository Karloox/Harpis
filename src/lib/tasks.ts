import { relativeDay, today } from "./dates.ts";

export const STATUSES = ["todo", "doing", "done"] as const; // RN-005
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = { todo: "A fazer", doing: "Fazendo", done: "Feito" };
export type OriginType = "meeting" | "decision" | "document" | "manual";

export type Task = {
  id: string;
  title: string;
  status: Status;
  position: number;
  assignee_id: string | null;
  due_date: string | null;
  origin_type: OriginType;
  origin_id: string | null;
  completed_at: string | null;
  created_at: string;
};
export const TASK_COLUMNS =
  "id, title, status, position, assignee_id, due_date, origin_type, origin_id, completed_at, created_at";

type Placed = { id: string; position: number };
const STEP = 1024;

export const column = <T extends Task>(tasks: T[], status: Status) =>
  tasks
    .filter((t) => t.status === status)
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));

/**
 * Positions to write so that `id` lands at `index` of `others` (the sorted column without it).
 * Usually only the moved card; the whole column when there is no room between neighbours.
 */
export function placeAt(others: Placed[], id: string, index: number): Placed[] {
  const i = Math.max(0, Math.min(index, others.length));
  const before = others[i - 1]?.position;
  const after = others[i]?.position;
  if (before === undefined) return [{ id, position: after === undefined ? STEP : after - STEP }];
  if (after === undefined) return [{ id, position: before + STEP }];
  const middle = (before + after) / 2;
  if (middle > before && middle < after) return [{ id, position: middle }];
  const ids = others.map((t) => t.id);
  ids.splice(i, 0, id);
  return ids.map((x, n) => ({ id: x, position: (n + 1) * STEP }));
}

/** Moves a card to `index` of the `status` column, returning a new task list. */
export function move<T extends Task>(tasks: T[], id: string, status: Status, index: number): T[] {
  const others = column(tasks, status).filter((t) => t.id !== id);
  const positions = new Map(placeAt(others, id, index).map((p) => [p.id, p.position]));
  return tasks.map((t) => {
    const position = positions.get(t.id);
    if (position === undefined) return t;
    if (t.id !== id) return { ...t, position };
    return { ...t, position, status, completed_at: status === t.status ? t.completed_at : null };
  });
}

export type Filters = { q?: string; responsavel?: string; origem?: string; prazo?: string; coluna?: string };

export function matches(t: Task, f: Filters, day: string) {
  if (f.q && !t.title.toLocaleLowerCase("pt-BR").includes(f.q.toLocaleLowerCase("pt-BR"))) return false;
  if (f.responsavel && (f.responsavel === "nenhum" ? t.assignee_id !== null : t.assignee_id !== f.responsavel))
    return false;
  if (f.origem && t.origin_type !== f.origem) return false;
  if (f.coluna && t.status !== f.coluna) return false;
  const due = t.due_date;
  if (f.prazo === "sem") return !due;
  if (f.prazo === "atrasadas") return !!due && due < day && t.status !== "done";
  if (f.prazo === "hoje") return due === day;
  if (f.prazo === "semana") {
    const end = new Date(`${day}T12:00:00Z`);
    end.setUTCDate(end.getUTCDate() + ((7 - end.getUTCDay()) % 7)); // week ends on Sunday
    return !!due && due >= day && due <= end.toISOString().slice(0, 10);
  }
  return true;
}

export const ddmm = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

/** "amanhã 09:00" */
export function when(iso: string, timeZone: string) {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(date);
  return `${relativeDay(today(timeZone, date), today(timeZone))} ${time}`;
}

export type TaskEvent = {
  id: string;
  actor_id: string | null;
  kind: "created" | "moved" | "assignee_changed" | "due_changed" | "title_changed" | "comment";
  payload: { from?: string | null; to?: string | null; text?: string; origin_type?: OriginType };
  created_at: string;
};

const FROM_ORIGIN: Record<OriginType, string> = {
  meeting: " a partir da reunião",
  decision: " a partir de uma decisão",
  document: " a partir de um documento",
  manual: "",
};

/** RN-017 in words. `subject` is the task name when the line is outside the task itself. */
export function describeEvent(e: TaskEvent, name: (id: string) => string, subject = "a tarefa") {
  const { from, to } = e.payload;
  const due = (d?: string | null) => (d ? ddmm(d) : "sem prazo");
  const of = subject === "a tarefa" ? "" : ` de ${subject}`;
  switch (e.kind) {
    case "created":
      return `criou ${subject}${FROM_ORIGIN[e.payload.origin_type ?? "manual"]}`;
    case "moved":
      return `moveu ${subject} para ${STATUS_LABEL[to as Status]}`;
    case "assignee_changed":
      return `mudou o responsável${of}: ${from ? name(from) : "ninguém"} → ${to ? name(to) : "ninguém"}`;
    case "due_changed":
      return `mudou o prazo${of}: ${due(from)} → ${due(to)}`;
    case "title_changed":
      return `renomeou "${from}" para "${to}"`;
    case "comment":
      return `comentou em ${subject}`;
  }
}
