"use client";

import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDroppable, useSensor,
  useSensors, type DragEndEvent, type DragOverEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Plus, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/components/ws-link";
import { useEffect, useId, useState } from "react";
import { createTask, moveTask } from "@/app/(app)/e/[codigo]/projetos/actions";
import { OriginChip } from "@/components/origin-chip";
import { dueState, relativeDay, today } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { column, ddmm, matches, move, STATUS_LABEL, STATUSES, type Filters, type Status, type Task } from "@/lib/tasks";
import type { Origin } from "@/lib/tasks-origin";
import { Avatar, type Member } from "./avatar";
import { toast } from "./toast";

type Props = {
  projectId: string;
  tasks: Task[];
  origins: Record<string, Origin>;
  members: Member[];
  day: string;
  timeZone: string;
  readOnly: boolean;
};
type CardProps = Pick<Props, "origins" | "members" | "day" | "timeZone"> & { task: Task };

const FILTER_KEYS = ["q", "responsavel", "origem", "prazo", "coluna"] as const;
const DONE_PAGE = 10;
const DOT: Record<Status, string> = { todo: "bg-subtle", doing: "bg-accent", done: "bg-success" };

function CardBody({ task, origins, members, day, timeZone }: CardProps) {
  const done = task.status === "done";
  const state = dueState(task.due_date, task.status, day);
  const member = members.find((m) => m.id === task.assignee_id);
  const origin = origins[task.id] ?? { label: "Manual" };
  const dueColor = state === "overdue" ? "text-danger" : state === "today" ? "text-warning" : "text-muted";
  return (
    <>
      <p className={`line-clamp-2 font-medium break-words ${done ? "text-muted line-through" : ""}`}>{task.title}</p>
      {/* the chip is its own link: keep its clicks and keys away from the card */}
      <div className="mt-2 flex" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <OriginChip type={task.origin_type} label={origin.label} href={origin.href} />
      </div>
      <div className="mt-2 flex min-h-6 items-center justify-between gap-2 text-xs">
        {done && task.completed_at && (
          <span className="flex items-center gap-1 text-success">
            <Check size={14} aria-hidden />
            <span className="sr-only">Concluída em </span>
            {ddmm(today(timeZone, new Date(task.completed_at)))}
          </span>
        )}
        {!done && task.due_date && (
          <span className={`flex items-center gap-1 ${dueColor}`}>
            {state === "overdue" && <TriangleAlert size={14} aria-label="Atrasada" />}
            <span className="sr-only">Prazo: </span>
            {relativeDay(task.due_date, day)}
          </span>
        )}
        <span className="ml-auto">{member && <Avatar member={member} />}</span>
      </div>
    </>
  );
}

function Card({ onOpen, readOnly, ...props }: CardProps & { onOpen: (id: string) => void; readOnly: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: props.task.id,
    disabled: readOnly,
  });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <div
        {...attributes}
        {...listeners}
        ref={setActivatorNodeRef}
        aria-disabled={undefined}
        aria-roledescription="cartão de tarefa"
        onClick={() => onOpen(props.task.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !isDragging) onOpen(props.task.id);
          else listeners?.onKeyDown?.(e);
        }}
        className={`card cursor-pointer p-3.5 transition-[box-shadow,border-color,translate] duration-150 hover:-translate-y-0.5 hover:border-[#c3cfde] hover:shadow-float ${isDragging ? "border-2 border-dashed border-primary *:invisible" : ""}`}
      >
        <CardBody {...props} />
      </div>
    </li>
  );
}

function AddTask({ projectId, status }: { projectId: string; status: Status }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  if (!open)
    return (
      <button type="button" className="btn-ghost w-full justify-start text-muted" onClick={() => setOpen(true)}>
        <Plus size={16} aria-hidden /> Adicionar tarefa
      </button>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        setPending(true);
        const result = await createTask({ projectId, status, title: value });
        setPending(false);
        setError(result.error ?? "");
        if (!result.error) setValue("");
      }}
    >
      <input
        className="input"
        aria-label={`Título da nova tarefa em ${STATUS_LABEL[status]}`}
        aria-invalid={!!error}
        placeholder="Título e Enter"
        maxLength={140}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        onBlur={() => !value && setOpen(false)}
      />
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  );
}

function Column({ status, count, children }: { status: Status; count: number; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABEL[status]}
      className="flex w-[85vw] shrink-0 snap-start flex-col gap-2 rounded-2xl bg-surface-alt p-3 md:w-auto md:max-w-80 md:min-w-70 md:flex-1"
    >
      <h2 className="flex items-center gap-2 px-1 pb-1 text-base font-semibold">
        <span aria-hidden className={`size-2.5 rounded-full ${DOT[status]}`} />
        {STATUS_LABEL[status]}
        <span className="badge ml-auto bg-surface font-sans text-muted">{count}</span>
      </h2>
      {children}
    </section>
  );
}

/** T-10 */
export function Board({ projectId, tasks: saved, readOnly, ...rest }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const dndId = useId();
  const [tasks, setTasks] = useState(saved);
  const [seen, setSeen] = useState(saved);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState(saved);
  const [shown, setShown] = useState(DONE_PAGE);
  // take fresh server data, except in the middle of a drag
  if (!activeId && seen !== saved) {
    setSeen(saved);
    setTasks(saved);
  }

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel(`quadro-${projectId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `project_id=eq.${projectId}` }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), 300);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [projectId, router]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter is left free to open the card
      keyboardCodes: { start: ["Space"], end: ["Space", "Enter"], cancel: ["Escape"] },
    }),
  );

  const filters: Filters = Object.fromEntries(FILTER_KEYS.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])));
  const filterCount = Object.keys(filters).length;
  function setParams(change: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(change)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    window.history.replaceState(null, "", `?${next}`);
  }
  const open = (id: string) => {
    const next = new URLSearchParams(params);
    next.set("tarefa", id);
    router.push(`?${next}`, { scroll: false });
  };

  const statusOf = (id: string) =>
    (STATUSES as readonly string[]).includes(id) ? (id as Status) : tasks.find((t) => t.id === id)?.status;
  const titleOf = (id: string | number) => tasks.find((t) => t.id === id)?.title ?? "";
  const columnOf = (id: string | number) => STATUS_LABEL[statusOf(String(id)) ?? "todo"];

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const id = String(active.id);
    const to = statusOf(String(over.id));
    if (!to || to === statusOf(id)) return;
    const index = column(tasks, to).findIndex((t) => t.id === over.id);
    setTasks(move(tasks, id, to, index < 0 ? tasks.length : index));
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return setTasks(snapshot);
    const id = String(active.id);
    const to = statusOf(String(over.id));
    if (!to) return;
    const index = column(tasks, to).findIndex((t) => t.id === over.id);
    const next = over.id !== id && index >= 0 ? move(tasks, id, to, index) : tasks;
    setTasks(next);

    const before = new Map(snapshot.map((t) => [t.id, t]));
    const changed = next.filter((t) => before.get(t.id)?.position !== t.position || before.get(t.id)?.status !== t.status);
    if (!changed.length) return;
    const moved = next.find((t) => t.id === id)!;
    const updates = [moved, ...changed.filter((t) => t.id !== id)].map((t) => ({ id: t.id, position: t.position }));
    const result = await moveTask(id, moved.status, updates).catch(() => ({ error: "rede" }));
    if (result.error) {
      setTasks(snapshot);
      toast("Não foi possível mover. Tente de novo.");
    }
  }

  const dragged = tasks.find((t) => t.id === activeId);
  const select = "input w-auto max-w-full";

  return (
    <>
      <div role="search" className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          className={select}
          aria-label="Filtrar por título"
          placeholder="Filtrar por título"
          value={filters.q ?? ""}
          onChange={(e) => setParams({ q: e.target.value })}
        />
        <select className={select} aria-label="Responsável" value={filters.responsavel ?? ""} onChange={(e) => setParams({ responsavel: e.target.value })}>
          <option value="">Responsável: todos</option>
          <option value="nenhum">Sem responsável</option>
          {rest.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className={select} aria-label="Origem" value={filters.origem ?? ""} onChange={(e) => setParams({ origem: e.target.value })}>
          <option value="">Origem: todas</option>
          <option value="meeting">Reunião</option>
          <option value="decision">Decisão</option>
          <option value="document">Documento</option>
          <option value="manual">Manual</option>
        </select>
        <select className={select} aria-label="Prazo" value={filters.prazo ?? ""} onChange={(e) => setParams({ prazo: e.target.value })}>
          <option value="">Prazo: todos</option>
          <option value="atrasadas">Atrasadas</option>
          <option value="hoje">Hoje</option>
          <option value="semana">Esta semana</option>
          <option value="sem">Sem prazo</option>
        </select>
        {filterCount > 0 && (
          <button type="button" className="btn-ghost" onClick={() => setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, ""])))}>
            {filterCount} {filterCount === 1 ? "filtro" : "filtros"} · Limpar
          </button>
        )}
      </div>

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={({ active }) => {
          setSnapshot(tasks);
          setActiveId(String(active.id));
        }}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null);
          setTasks(snapshot);
        }}
        accessibility={{
          screenReaderInstructions: {
            draggable: "Enter abre a tarefa. Espaço pega o cartão, as setas movem, Espaço solta e Esc cancela.",
          },
          announcements: {
            onDragStart: ({ active }) => `Você pegou "${titleOf(active.id)}".`,
            onDragOver: ({ active, over }) => (over ? `"${titleOf(active.id)}" está em ${columnOf(over.id)}.` : undefined),
            onDragEnd: ({ active, over }) =>
              over ? `"${titleOf(active.id)}" solta em ${columnOf(over.id)}.` : "Movimento cancelado.",
            onDragCancel: () => "Movimento cancelado.",
          },
        }}
      >
        <div className="flex snap-x snap-mandatory items-start gap-3 overflow-x-auto pb-4 md:snap-none">
          {STATUSES.map((status) => {
            let list = column(tasks, status).filter((t) => matches(t, filters, rest.day));
            const total = list.length;
            if (status === "done" && total > shown) {
              // the most recently completed ones, still in board order (no date yet = just dropped)
              const recent = new Set(
                [...list]
                  .sort((a, b) => (b.completed_at ?? "9").localeCompare(a.completed_at ?? "9"))
                  .slice(0, shown)
                  .map((t) => t.id),
              );
              list = list.filter((t) => recent.has(t.id));
            }
            return (
              <Column key={status} status={status} count={total}>
                <SortableContext items={list.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                  <ul className="flex min-h-12 flex-col gap-2">
                    {list.map((t) => <Card key={t.id} {...rest} task={t} onOpen={open} readOnly={readOnly} />)}
                  </ul>
                </SortableContext>
                {total > list.length && (
                  <button type="button" className="btn-ghost" onClick={() => setShown(shown + DONE_PAGE)}>
                    Mostrar mais ({total - list.length})
                  </button>
                )}
                {!readOnly && <AddTask projectId={projectId} status={status} />}
              </Column>
            );
          })}
        </div>
        <DragOverlay>
          {dragged && (
            <div className="card rotate-2 cursor-grabbing p-3 shadow-float">
              <CardBody {...rest} task={dragged} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  );
}
