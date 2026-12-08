/** Today as YYYY-MM-DD in the workspace time zone, never the server's. */
export function today(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** RN-015. `due` and `day` are YYYY-MM-DD. */
export function dueState(due: string | null, status: string, day: string): "overdue" | "today" | null {
  if (!due || status === "done") return null;
  return due < day ? "overdue" : due === day ? "today" : null;
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** "hoje", "amanhã", "em 3 dias" up to 7 days, DD/MM after that. */
export function relativeDay(date: string, day: string) {
  const n = daysBetween(day, date);
  if (n === 0) return "hoje";
  if (n === 1) return "amanhã";
  if (n === -1) return "ontem";
  if (Math.abs(n) <= 7) return n > 0 ? `em ${n} dias` : `há ${-n} dias`;
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}
