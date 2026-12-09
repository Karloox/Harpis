import { LayoutGrid, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/ws-link";
import { Avatar } from "@/components/tasks/avatar";
import { NewProject, ProjectMenu } from "@/components/tasks/project-controls";
import { getContext, getMembers } from "@/lib/context";
import { dueState, relativeDay, today } from "@/lib/dates";
import { selectAll } from "@/lib/tasks-origin";

export const metadata: Metadata = { title: "Projetos" };

const FILTERS = { ativos: "Ativos", arquivados: "Arquivados", todos: "Todos" };

type Project = { id: string; name: string; description: string | null; archived_at: string | null; updated_at: string };
type Row = { project_id: string; updated_at: string };
type TaskRow = Row & { status: string; due_date: string | null; assignee_id: string | null };
type MeetingRow = Row & { starts_at: string; status: string };

/** T-07 */
export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { supabase, workspace, role } = await getContext();
  const { filtro } = await searchParams;
  const filter = filtro === "arquivados" || filtro === "todos" ? filtro : "ativos";

  const live = <T,>(table: string, columns: string) =>
    selectAll<T>((from, to) =>
      supabase.from(table).select(columns).eq("workspace_id", workspace.id).is("deleted_at", null)
        .order("id").range(from, to),
    );
  const [projects, tasks, meetings, documents, members] = await Promise.all([
    live<Project>("projects", "id, name, description, archived_at, updated_at"),
    live<TaskRow>("tasks", "project_id, status, due_date, assignee_id, updated_at"),
    live<MeetingRow>("meetings", "project_id, starts_at, status, updated_at"),
    live<Row>("documents", "project_id, updated_at"),
    getMembers(workspace.id),
  ]);

  const day = today(workspace.timezone);
  const dayOf = (iso: string) => today(workspace.timezone, new Date(iso));
  const activity = new Map(projects.map((p) => [p.id, Date.parse(p.updated_at)]));
  for (const row of [...tasks, ...meetings, ...documents])
    activity.set(row.project_id, Math.max(activity.get(row.project_id) ?? 0, Date.parse(row.updated_at)));

  const visible = projects
    .filter((p) => filter === "todos" || !!p.archived_at === (filter === "arquivados"))
    .sort((a, b) => activity.get(b.id)! - activity.get(a.id)!);

  return (
    <>
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="page-title mr-auto">Projetos</h1>
        <nav aria-label="Filtro de projetos" className="flex gap-1">
          {Object.entries(FILTERS).map(([key, label]) => (
            <Link
              key={key}
              href={key === "ativos" ? "/projetos" : `/projetos?filtro=${key}`}
              aria-current={filter === key ? "page" : undefined}
              className="btn-ghost aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
            >
              {label}
            </Link>
          ))}
        </nav>
        {/* the empty state has its own button, and only one instance may react to ?novo=1 */}
        {projects.length > 0 && <NewProject />}
      </header>

      {projects.length === 0 && (
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <LayoutGrid className="text-subtle" aria-hidden />
          <p>Crie seu primeiro projeto para começar</p>
          <NewProject />
        </div>
      )}
      {projects.length > 0 && visible.length === 0 && <p className="text-muted">Nenhum projeto neste filtro.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => {
          const mine = tasks.filter((t) => t.project_id === p.id);
          const done = mine.filter((t) => t.status === "done").length;
          const late = mine.filter((t) => dueState(t.due_date, t.status, day) === "overdue").length;
          const next = meetings
            .filter((m) => m.project_id === p.id && m.status !== "done" && dayOf(m.starts_at) >= day)
            .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
          const people = members.filter((m) => mine.some((t) => t.assignee_id === m.id));
          return (
            <li key={p.id} className="card relative flex flex-col gap-3 p-5 transition-[border-color,box-shadow] hover:border-primary hover:shadow-float">
              <div className="flex items-center gap-3">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft font-title text-lg font-semibold text-primary">
                  {p.name[0].toUpperCase()}
                </span>
                <h2 className="min-w-0 flex-1 truncate font-title text-lg font-semibold">
                  {/* the ::after stretches the link over the whole card */}
                  <Link href={`/projetos/${p.id}`} className="after:absolute after:inset-0">{p.name}</Link>
                </h2>
                {p.archived_at && <span className="badge bg-surface-alt text-muted">Arquivado</span>}
                <div className="relative z-10">
                  <ProjectMenu project={p} isOwner={role === "owner"} />
                </div>
              </div>
              <p className="min-h-[22px] truncate text-muted">{p.description || "Sem descrição"}</p>
              <div className="flex items-center gap-3 text-xs text-muted">
                <div role="progressbar" aria-label="Tarefas feitas" aria-valuemin={0} aria-valuemax={mine.length} aria-valuenow={done} className="h-2 flex-1 overflow-hidden rounded-full bg-surface-alt">
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${mine.length ? (done / mine.length) * 100 : 0}%` }} />
                </div>
                <span className="tabular-nums">{mine.length ? `${done} de ${mine.length} tarefas` : "Sem tarefas"}</span>
              </div>
              {late > 0 && (
                <p className="flex items-center gap-1 text-xs text-danger">
                  <TriangleAlert size={14} aria-hidden /> {late} {late === 1 ? "atrasada" : "atrasadas"}
                </p>
              )}
              <p className="text-xs text-muted">
                {next ? `Próx. reunião: ${relativeDay(dayOf(next.starts_at), day)}` : "Sem reuniões agendadas"}
              </p>
              <div className="flex min-h-6 items-center gap-1">
                {people.slice(0, 3).map((m) => <Avatar key={m.id} member={m} />)}
                {people.length > 3 && <span className="text-xs text-muted">+{people.length - 3}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
