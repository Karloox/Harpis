"use client";

import { CalendarClock, ChevronRight, TriangleAlert, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import Link from "@/components/ws-link";
import { useRouter } from "@/components/ws-link";
import { useEffect, useRef, useState } from "react";
import { OriginChip } from "@/components/origin-chip";
import { createClient } from "@/lib/supabase/client";
import { setTaskStatus } from "./actions";

export type DayTask = {
  id: string;
  title: string;
  status: "todo" | "doing";
  project: string;
  dueLabel: string;
  group: "overdue" | "today" | "week" | "nodate";
  origin: { type: "meeting" | "decision" | "document" | "manual"; label: string; href?: string };
};

/** Two columns of Meu dia, task completion with undo, and live updates. */
export function Day({ workspaceId, tasks, meetings, empty }: {
  workspaceId: string;
  tasks: DayTask[];
  meetings: React.ReactNode;
  empty: boolean;
}) {
  const router = useRouter();
  const [done, setDone] = useState<string[]>([]);
  const [toast, setToast] = useState<{ task?: DayTask; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout>;
    // Delayed so a task completed here stays visible for its 2 s.
    const bump = () => { clearTimeout(timer); timer = setTimeout(() => router.refresh(), 2000); };
    const channel = supabase.channel("meu-dia");
    for (const table of ["tasks", "meetings", "next_steps"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `workspace_id=eq.${workspaceId}` }, bump);
    }
    channel.subscribe();
    return () => { clearTimeout(timer); supabase.removeChannel(channel); };
  }, [workspaceId, router]);

  function show(next: { task?: DayTask; text: string }) {
    clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  async function complete(task: DayTask) {
    setDone((d) => [...d, task.id]);
    const { error } = await setTaskStatus(task.id, "done");
    if (error) {
      setDone((d) => d.filter((id) => id !== task.id));
      return show({ text: error });
    }
    show({ task, text: "Tarefa concluída" });
    setTimeout(() => router.refresh(), 2000);
  }

  async function undo(task: DayTask) {
    const { error } = await setTaskStatus(task.id, task.status);
    if (error) return show({ text: error });
    setDone((d) => d.filter((id) => id !== task.id));
    setToast(null);
    router.refresh();
  }

  const list = (items: DayTask[]) => (
    <ul className="card divide-y divide-border overflow-hidden">
      {items.map((t) => {
        const checked = done.includes(t.id);
        return (
          <li key={t.id} className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-background">
            {/* O label estende o alvo de toque para 44px sem mudar o layout. */}
            <label className="-m-[13px] shrink-0 cursor-pointer p-[13px]">
              <input type="checkbox" className="mt-0.5 block size-[18px] cursor-pointer" checked={checked} disabled={checked}
                onChange={() => complete(t)} aria-label={`Concluir "${t.title}"`} />
            </label>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/inicio?tarefa=${t.id}`} scroll={false}
                  className={`min-w-0 font-medium break-words hover:underline ${checked ? "text-subtle line-through" : ""}`}>
                  {t.title}
                </Link>
                <OriginChip {...t.origin} />
              </div>
              <div className="text-xs text-subtle">
                {t.project} ·{" "}
                {t.group === "overdue"
                  ? <span className="text-danger"><TriangleAlert size={12} aria-hidden className="inline" /> venceu {t.dueLabel}</span>
                  : t.dueLabel ? `vence ${t.dueLabel}` : "sem prazo"}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );

  const overdue = tasks.filter((t) => t.group === "overdue");
  const todays = tasks.filter((t) => t.group === "today");
  const week = tasks.filter((t) => t.group === "week");
  const undated = tasks.filter((t) => t.group === "nodate");

  return (
    <>
      {empty ? (
        <EmptyState icon={CalendarClock} action={<Link href="/reunioes?novo=1" className="btn-primary"><Plus size={16} aria-hidden /> Nova reunião</Link>}>
          Nada para hoje. Que tal planejar a próxima reunião?
        </EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
          <section aria-labelledby="reunioes-hoje" className="min-w-0">
            <h2 id="reunioes-hoje" className="section-title mb-3">Reuniões de hoje</h2>
            {meetings}
          </section>
          <section aria-labelledby="minhas-tarefas" className="min-w-0 space-y-3">
            <h2 id="minhas-tarefas" className="section-title">Minhas tarefas</h2>
            {overdue.length > 0 && (
              <>
                <h3 className="flex items-center gap-2 pt-1 font-semibold text-danger">Atrasadas <span className="badge bg-danger-soft text-danger">{overdue.length}</span></h3>
                {list(overdue)}
              </>
            )}
            {todays.length > 0 && (
              <>
                <h3 className="font-semibold">Vencem hoje ({todays.length})</h3>
                {list(todays)}
              </>
            )}
            {!overdue.length && !todays.length && <p className="empty-note">Nenhuma tarefa para hoje. Bom momento para adiantar a semana.</p>}
            {undated.length > 0 && (
              <>
                <h3 className="font-semibold">Sem prazo ({undated.length})</h3>
                {list(undated)}
              </>
            )}
            {week.length > 0 && (
              <details className="group">
                <summary className="flex cursor-pointer items-center gap-1 font-semibold">
                  <ChevronRight size={16} aria-hidden className="group-open:rotate-90" /> Próximos 7 dias ({week.length})
                </summary>
                <div className="mt-3">{list(week)}</div>
              </details>
            )}
          </section>
        </div>
      )}
      <div role="status" className="fixed bottom-4 right-4 z-30">
        {toast && (
          <div className="card flex items-center gap-3 p-3 shadow-float">
            <span>{toast.text}</span>
            {toast.task && <button type="button" className="btn-ghost text-primary" onClick={() => undo(toast.task!)}>Desfazer</button>}
          </div>
        )}
      </div>
    </>
  );
}
