import { ArrowRight, CalendarClock, MessageSquare, Pencil, Plus, UserRound, type LucideIcon } from "lucide-react";
import Link from "@/components/ws-link";
import { getMembers } from "@/lib/context";
import { dueState, relativeDay, today } from "@/lib/dates";
import { describeEvent, STATUS_LABEL, STATUSES, when, type TaskEvent } from "@/lib/tasks";
import { selectAll } from "@/lib/tasks-origin";
import { getProject } from "./get-project";

type Event = TaskEvent & { tasks: { title: string } };

const EVENT_ICON: Record<string, LucideIcon> = {
  created: Plus,
  moved: ArrowRight,
  assignee_changed: UserRound,
  due_changed: CalendarClock,
  title_changed: Pencil,
  comment: MessageSquare,
};

/** T-09 */
export default async function ProjectOverview({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ atividade?: string }>;
}) {
  const { project, supabase, workspace } = await getProject((await params).id);
  const limit = Math.min(Math.max(Math.trunc(Number((await searchParams).atividade)) || 20, 20), 500);
  const day = today(workspace.timezone);
  const dayOf = (iso: string) => today(workspace.timezone, new Date(iso));
  // a day of slack covers every time zone; the exact cut is done below
  const since = new Date(Date.parse(day) - 86_400_000).toISOString();

  const [tasks, meetings, documents, events, members] = await Promise.all([
    selectAll<{ status: string; due_date: string | null }>((from, to) =>
      supabase.from("tasks").select("status, due_date").eq("project_id", project.id).is("deleted_at", null)
        .order("id").range(from, to),
    ),
    supabase.from("meetings").select("id, title, starts_at").eq("project_id", project.id).is("deleted_at", null)
      .neq("status", "done").gte("starts_at", since).order("starts_at").limit(20),
    supabase.from("documents").select("id, title, version_major, version_minor").eq("project_id", project.id)
      .is("deleted_at", null).order("updated_at", { ascending: false }).limit(3),
    // one extra row tells whether there is more
    supabase.from("task_events").select("id, actor_id, kind, payload, created_at, tasks!inner(title)")
      .eq("tasks.project_id", project.id).is("tasks.deleted_at", null)
      .order("created_at", { ascending: false }).limit(limit + 1),
    getMembers(workspace.id),
  ]);
  for (const result of [meetings, documents, events]) if (result.error) throw new Error(result.error.message);

  const upcoming = meetings.data!.filter((m) => dayOf(m.starts_at) >= day).slice(0, 3);
  const feed = events.data as unknown as Event[];
  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "Alguém";
  const board = `/projetos/${project.id}/quadro`;
  const counters = [
    ...STATUSES.map((s) => ({
      label: STATUS_LABEL[s],
      count: tasks.filter((t) => t.status === s).length,
      href: `${board}?coluna=${s}`,
    })),
    {
      label: "Atrasadas",
      count: tasks.filter((t) => dueState(t.due_date, t.status, day) === "overdue").length,
      href: `${board}?prazo=atrasadas`,
    },
  ];
  const heading = "mb-2 text-base font-semibold";

  return (
    <>
      <ul className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {counters.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className="card block p-4 hover:border-primary">
              <span className="text-muted">{c.label}</span>
              <span className="block text-xl font-semibold">{c.count}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
          <section>
            <h2 className={heading}>Próximas reuniões</h2>
            <ul className="space-y-1">
              {upcoming.map((m) => (
                <li key={m.id}>
                  <span className="text-muted">{when(m.starts_at, workspace.timezone)}</span>{" "}
                  <Link href={`/reunioes/${m.id}`} className="text-primary">{m.title}</Link>
                </li>
              ))}
            </ul>
            {!upcoming.length && <p className="text-muted">Nenhuma reunião agendada.</p>}
          </section>
          <section>
            <h2 className={heading}>Documentos recentes</h2>
            <ul className="space-y-1">
              {documents.data!.map((d) => (
                <li key={d.id}>
                  <Link href={`/documentos/${d.id}`} className="text-primary">{d.title}</Link>{" "}
                  <span className="text-muted">v{d.version_major}.{d.version_minor}</span>
                </li>
              ))}
            </ul>
            {!documents.data!.length && <p className="text-muted">Nenhum documento ainda.</p>}
          </section>
        </div>
        <section>
          <h2 className={heading}>Atividade recente</h2>
          <ul className="relative space-y-4">
            <span aria-hidden className="absolute top-2 bottom-2 left-4 w-px bg-border" />
            {feed.slice(0, limit).map((e) => {
              const Icon = EVENT_ICON[e.kind] ?? Pencil;
              return (
                <li key={e.id} className="relative flex items-start gap-3">
                  <span aria-hidden className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-primary">
                    <Icon size={14} strokeWidth={2} />
                  </span>
                  <p className="min-w-0 pt-1">
                    <strong className="font-semibold">{name(e.actor_id)}</strong> {describeEvent(e, name, `"${e.tasks.title}"`)}
                    <span className="block text-xs text-subtle">{relativeDay(dayOf(e.created_at), day)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
          {!feed.length && <p className="text-muted">Nada aconteceu ainda.</p>}
          {feed.length > limit && limit < 500 && (
            <Link href={`?atividade=${limit + 20}`} scroll={false} className="btn-ghost mt-2">Ver mais</Link>
          )}
        </section>
      </div>
    </>
  );
}
