import { CalendarClock, TriangleAlert } from "lucide-react";
import Form from "next/form";
import { LiveFilter } from "@/components/live-filter";
import Link from "@/components/ws-link";
import { Avatars, STATUS_LABELS, StatusBadge } from "@/components/meetings/bits";
import { upcomingGroup, wallClock, zonedToUtc, type Status } from "@/components/meetings/lib";
import { NewMeeting } from "@/components/meetings/new-meeting";
import { getContext, getMembers, wsHref } from "@/lib/context";
import { today } from "@/lib/dates";

const PAGE_SIZE = 20;
const HALF_HOUR = 30 * 60_000;

type Row = {
  id: string;
  title: string;
  starts_at: string;
  status: Status;
  projects: { name: string };
  meeting_participants: { user_id: string }[];
  next_steps: { task_id: string | null }[];
};

export default async function MeetingsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const { supabase, userId, workspace } = await getContext();
  const tz = workspace.timezone;

  const status = STATUS_LABELS.find((s) => s.value === one("status"))?.value ?? "";
  const page = Math.max(1, Number.parseInt(one("pagina"), 10) || 1);
  const day = today(tz);
  const startOfToday = zonedToUtc(`${day}T00:00`, tz);

  // Trusted only after the project list confirms it exists (below); the query itself is scoped to this company.
  const wanted = /^[0-9a-f-]{36}$/i.test(one("projeto")) ? one("projeto") : "";
  const query = () => {
    let q = supabase
      .from("meetings")
      .select("id, title, starts_at, status, projects!inner(name), meeting_participants(user_id), next_steps(task_id)", { count: "exact" })
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .is("projects.deleted_at", null);
    if (wanted) q = q.eq("project_id", wanted);
    if (status) q = q.eq("status", status);
    return q;
  };
  const [projectsResult, upcoming, past, members] = await Promise.all([
    supabase.from("projects").select("id, name, archived_at")
      .eq("workspace_id", workspace.id).is("deleted_at", null).order("name"),
    // ponytail: upcoming is not paginated; the API caps it at 1000 rows.
    query().gte("starts_at", startOfToday).order("starts_at"),
    query()
      .lt("starts_at", startOfToday)
      .order("starts_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    getMembers(workspace.id),
  ]);
  const failure = projectsResult.error ?? upcoming.error ?? past.error;
  if (failure) throw new Error(failure.message);
  const projects = projectsResult.data ?? [];
  const projectId = projects.some((p) => p.id === wanted) ? wanted : "";

  const next = upcoming.data as unknown as Row[];
  const previous = past.data as unknown as Row[];
  const groups = [
    ...(["Hoje", "Esta semana", "Próximas"] as const).map((title) => ({
      title: title as string,
      rows: next.filter((m) => upcomingGroup(wallClock(m.starts_at, tz).slice(0, 10), day) === title),
    })),
    { title: "Anteriores", rows: previous },
  ].filter((g) => g.rows.length);

  const href = (changes: Record<string, string>) => {
    const search = new URLSearchParams(
      Object.entries({ projeto: projectId, status, ...changes }).filter(([, v]) => v),
    ).toString();
    return search ? `/reunioes?${search}` : "/reunioes";
  };
  const when = (iso: string) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

  const newMeeting = (
    <NewMeeting
      projects={projects.filter((p) => !p.archived_at)}
      members={members}
      userId={userId}
      defaultStart={wallClock(new Date(Math.ceil(new Date().getTime() / HALF_HOUR) * HALF_HOUR), tz)}
      defaultProject={projectId}
      openFromUrl={one("novo") === "1"}
      closeHref={href({ pagina: one("pagina") })}
    />
  );
  const empty = !groups.length && !projectId && !status && page === 1;

  const formAction = await wsHref("/reunioes");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="page-title">Reuniões</h1>
        <div className="flex flex-wrap items-end gap-2">
        <Form action={formAction} className="flex flex-wrap items-end gap-2">
          <label>
            <span className="label">Projeto</span>
            <select name="projeto" className="input" defaultValue={projectId} key={projectId}>
              <option value="">Todos</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Status</span>
            <select name="status" className="input" defaultValue={status} key={status}>
              <option value="">Todos</option>
              {STATUS_LABELS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <LiveFilter />
        </Form>
        {!empty && newMeeting}
        </div>
      </div>

      {empty ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <CalendarClock className="text-subtle" aria-hidden />
          <p>Nenhuma reunião ainda. A primeira ata é onde o Harpis começa a fazer sentido.</p>
          {newMeeting}
        </div>
      ) : !groups.length ? (
        <p className="text-muted">Nenhuma reunião com esses filtros. <Link className="text-primary underline" href="/reunioes">Limpar filtros</Link></p>
      ) : (
        groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-2 text-xs font-semibold uppercase text-muted">{group.title}</h2>
            <ul className="card divide-y divide-border">
              {group.rows.map((m) => {
                const open = m.status === "done" ? m.next_steps.filter((s) => !s.task_id).length : 0;
                return (
                  <li key={m.id}>
                    <Link href={`/reunioes/${m.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-alt">
                      <span className="w-36 text-xs text-subtle">{when(m.starts_at)}</span>
                      <span className="min-w-40 flex-1 font-semibold">{m.title}</span>
                      {!projectId && <span className="text-muted">{m.projects.name}</span>}
                      <Avatars people={members.filter((p) => m.meeting_participants.some((x) => x.user_id === p.id))} />
                      <StatusBadge status={m.status} />
                      {open > 0 && (
                        <span className="badge bg-warning-soft text-warning">
                          <TriangleAlert size={12} aria-hidden /> {open} {open === 1 ? "pendência" : "pendências"}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      {(page > 1 || (past.count ?? 0) > page * PAGE_SIZE) && (
        <nav aria-label="Reuniões anteriores" className="flex justify-end gap-2">
          {page > 1 && <Link className="btn-secondary" href={href({ pagina: String(page - 1) })}>Mais recentes</Link>}
          {(past.count ?? 0) > page * PAGE_SIZE && <Link className="btn-secondary" href={href({ pagina: String(page + 1) })}>Mais antigas</Link>}
        </nav>
      )}
    </div>
  );
}
