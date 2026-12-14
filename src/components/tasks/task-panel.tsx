"use client";

import { codeOf, wsPath } from "@/lib/links";
import { Check, Ellipsis, RotateCcw, TriangleAlert, X } from "lucide-react";
import Link from "@/components/ws-link";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/components/ws-link";
import { useEffect, useRef, useState } from "react";
import {
  addChecklistItem, addComment, deleteTask, duplicateTask, restoreTask, setChecklistItem, updateTask, type Result,
} from "@/app/(app)/e/[codigo]/projetos/actions";
import { OriginChip } from "@/components/origin-chip";
import { dueState, today } from "@/lib/dates";
import { ddmm, describeEvent, STATUS_LABEL, STATUSES, type Status, type Task, type TaskEvent } from "@/lib/tasks";
import type { Origin } from "@/lib/tasks-origin";
import { Avatar, type Member } from "./avatar";
import { toast } from "./toast";

export type TaskDetail = Task & {
  description: string | null;
  checklist: { id: string; text: string; done: boolean }[];
  events: TaskEvent[];
};

/** @mentions are only highlighted in the MVP. */
function mentions(text: string, members: Member[]) {
  const names = members
    .flatMap((m) => [m.name, m.name.split(" ")[0]])
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return text;
  return text
    .split(new RegExp(`(@(?:${names.join("|")}))`, "gi"))
    .map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-primary">{part}</strong> : part));
}

/** T-11. A native modal dialog gives the focus trap and Esc. */
export function TaskPanel({ task, origin, project, members, day, timeZone, readOnly }: {
  task: TaskDetail;
  origin: Origin;
  project: { id: string; name: string };
  members: Member[];
  day: string;
  timeZone: string;
  readOnly: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<{ note?: string; error?: string }>({});
  // Closing on cleanup matters: Cache Components keeps left routes hidden, and an open modal would block the page.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const go = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("tarefa", id);
    else next.delete("tarefa");
    router.push(`?${next}`, { scroll: false });
  };
  async function save(action: Promise<Result>) {
    setState({});
    const { error } = await action;
    setState(error ? { error } : { note: "Salvo" });
    return !error;
  }
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? "alguém";
  const done = task.status === "done";
  const overdue = dueState(task.due_date, task.status, day) === "overdue";
  const doneItems = task.checklist.filter((i) => i.done).length;

  async function copyLink() {
    const url = location.origin + wsPath(codeOf(location.pathname), `/projetos/${project.id}/quadro?tarefa=${task.id}`);
    try {
      await navigator.clipboard.writeText(url);
      setState({ note: "Link copiado" });
    } catch {
      setState({ error: `Copie o link: ${url}` });
    }
  }
  async function duplicate() {
    const result = await duplicateTask(task.id);
    if (result.error) setState({ error: result.error });
    else go(result.id!);
  }
  async function remove() {
    const { error } = await deleteTask(task.id);
    if (error) return setState({ error });
    go(null);
    toast("Tarefa excluída.", async () => {
      const undone = await restoreTask(task.id);
      if (undone.error) toast(undone.error);
    });
  }

  const item = "btn-ghost w-full justify-start";
  return (
    <dialog
      ref={ref}
      aria-label={`Tarefa: ${task.title}`}
      onCancel={(e) => {
        e.preventDefault();
        go(null);
      }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-surface text-text shadow-float backdrop:bg-text/40 md:w-120"
    >
      <div className="space-y-4 p-4 md:p-6">
        <div className="flex items-center gap-2">
          {!readOnly && (
            <button type="button" className="btn-secondary" onClick={() => save(updateTask(task.id, { status: done ? "todo" : "done" }))}>
              {done ? <RotateCcw size={16} aria-hidden /> : <Check size={16} aria-hidden />}
              {done ? "Reabrir" : "Marcar como feita"}
            </button>
          )}
          <span role="status" className="ml-auto text-xs text-muted">{state.note}</span>
          <details
            data-menu
            className="relative"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("button")) e.currentTarget.open = false;
            }}
          >
            <summary className="btn-ghost list-none px-2" aria-label="Mais ações">
              <Ellipsis size={16} aria-hidden />
            </summary>
            <div className="card absolute right-0 z-10 w-44 p-1 shadow-float">
              <button type="button" className={item} onClick={copyLink}>Copiar link</button>
              {!readOnly && (
                <>
                  <button type="button" className={item} onClick={duplicate}>Duplicar</button>
                  <button type="button" className={`${item} text-danger`} onClick={remove}>Excluir</button>
                </>
              )}
            </div>
          </details>
          <button type="button" className="btn-ghost px-2" aria-label="Fechar" onClick={() => go(null)}>
            <X size={16} aria-hidden />
          </button>
        </div>
        {state.error && <p role="alert" className="error">{state.error}</p>}

        <textarea
          key={task.title}
          className="input resize-none text-xl font-semibold"
          aria-label="Título"
          rows={2}
          maxLength={140}
          readOnly={readOnly}
          defaultValue={task.title}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            e.currentTarget.blur();
          }}
          onBlur={(e) => e.target.value.trim() !== task.title && save(updateTask(task.id, { title: e.target.value }))}
        />
        <div>
          <OriginChip type={task.origin_type} label={origin.label} href={origin.href} />
          {origin.quote && <blockquote className="mt-2 text-muted">“{origin.quote}”</blockquote>}
        </div>

        <div className="grid grid-cols-[7rem_1fr] items-center gap-2 border-t border-border pt-4">
          <label htmlFor="coluna" className="text-muted">Coluna</label>
          <select id="coluna" className="input" disabled={readOnly} value={task.status} onChange={(e) => save(updateTask(task.id, { status: e.target.value as Status }))}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <label htmlFor="responsavel" className="text-muted">Responsável</label>
          <select id="responsavel" className="input" disabled={readOnly} value={task.assignee_id ?? ""} onChange={(e) => save(updateTask(task.id, { assignee_id: e.target.value || null }))}>
            <option value="">Sem responsável</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <label htmlFor="prazo" className="text-muted">Prazo</label>
          <div className="flex items-center gap-2">
            <input
              key={task.due_date}
              id="prazo"
              type="date"
              className="input"
              readOnly={readOnly}
              defaultValue={task.due_date ?? ""}
              onBlur={(e) => (e.target.value || null) !== task.due_date && save(updateTask(task.id, { due_date: e.target.value || null }))}
            />
            {overdue && (
              <span className="badge bg-danger-soft text-danger">
                <TriangleAlert size={12} aria-hidden /> atrasada
              </span>
            )}
          </div>
          <span className="text-muted">Projeto</span>
          <Link href={`/projetos/${project.id}`} className="text-primary">{project.name}</Link>
        </div>

        <label className="block border-t border-border pt-4">
          <span className="label">Descrição</span>
          <textarea
            key={task.description}
            className="input"
            rows={4}
            readOnly={readOnly}
            defaultValue={task.description ?? ""}
            onBlur={(e) => e.target.value !== (task.description ?? "") && save(updateTask(task.id, { description: e.target.value || null }))}
          />
        </label>

        <section>
          <h3 className="mb-1 font-semibold">Checklist {task.checklist.length > 0 && `${doneItems}/${task.checklist.length}`}</h3>
          <ul>
            {task.checklist.map((i) => (
              <li key={i.id} className="flex items-center gap-2">
                <label className="flex flex-1 items-center gap-2">
                  <input type="checkbox" checked={i.done} disabled={readOnly} onChange={(e) => save(setChecklistItem(task.id, i.id, e.target.checked))} />
                  <span className={i.done ? "text-muted line-through" : ""}>{i.text}</span>
                </label>
                {!readOnly && (
                  <button type="button" className="btn-ghost px-2" aria-label={`Remover item ${i.text}`} onClick={() => save(setChecklistItem(task.id, i.id, null))}>
                    <X size={14} aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {!readOnly && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                if (await save(addChecklistItem(task.id, String(new FormData(form).get("item"))))) form.reset();
              }}
            >
              <input name="item" className="input mt-1" aria-label="Novo item do checklist" placeholder="Novo item e Enter" required maxLength={200} />
            </form>
          )}
        </section>

        <section className="border-t border-border pt-4">
          <h3 className="mb-2 font-semibold">Atividade</h3>
          <ul className="space-y-2">
            {task.events.map((e) => {
              const actor = members.find((m) => m.id === e.actor_id);
              return (
                <li key={e.id} className="flex gap-2">
                  {actor && <Avatar member={actor} />}
                  <div className="min-w-0">
                    <p className="text-muted">
                      {actor?.name ?? "Alguém"} {e.kind === "comment" ? "comentou" : describeEvent(e, name)} ·{" "}
                      {ddmm(today(timeZone, new Date(e.created_at)))}
                    </p>
                    {e.kind === "comment" && (
                      <p className="break-words whitespace-pre-wrap">{mentions(e.payload.text ?? "", members)}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {!readOnly && (
            <form
              className="mt-3 flex items-end gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                if (await save(addComment(task.id, String(new FormData(form).get("comment"))))) form.reset();
              }}
            >
              <textarea name="comment" className="input" rows={2} aria-label="Comentário" placeholder="Escreva um comentário..." required maxLength={2000} />
              <button className="btn-primary">Enviar</button>
            </form>
          )}
        </section>
      </div>
    </dialog>
  );
}
