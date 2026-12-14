import { Check, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/ws-link";
import { StatusBadge } from "@/components/meetings/bits";
import type { Status } from "@/components/meetings/lib";
import { ActionForm } from "@/components/shell/action-form";
import { getContext } from "@/lib/context";
import { dueState, relativeDay, today } from "@/lib/dates";
import { getOrigins } from "@/lib/tasks-origin";
import { createAllTasks } from "./actions";
import { Detail } from "./detail";
import { Tour } from "./tour";
import { Day, type DayTask } from "./day";

export const metadata: Metadata = { title: "Meu dia" };

type Meeting = { title: string };

/** T-06, RN-025: only the signed-in person's day. */
export default async function Page({ searchParams }: { searchParams: Promise<{ tarefa?: string; tour?: string }> }) {
  const { tarefa, tour } = await searchParams;
  const { supabase, userId, email, workspace, role } = await getContext();
  const tz = workspace.timezone;
  const now = new Date();
  const day = today(tz, now);
  const weekEnd = new Date(Date.parse(day) + 7 * 86_400_000).toISOString().slice(0, 10);
  const around = (hours: number) => new Date(now.getTime() + hours * 3_600_000).toISOString();

  const count = (table: "projects" | "meetings" | "workspace_members") => {
    const q = supabase.from(table).select(table === "workspace_members" ? "user_id" : "id", { count: "exact", head: true }).eq("workspace_id", workspace.id);
    return table === "workspace_members" ? q : q.is("deleted_at", null);
  };
  const [profile, meetingRows, taskRows, stepRows, projectTotal, meetingTotal, memberTotal, inviteTotal] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    // ±48 h covers "today" in any time zone; the exact day is filtered below.
    supabase.from("meetings")
      .select("id, title, starts_at, status, projects!inner(name), meeting_participants(user_id)")
      .eq("workspace_id", workspace.id).is("deleted_at", null)
      .is("projects.deleted_at", null).is("projects.archived_at", null)
      .gte("starts_at", around(-48)).lte("starts_at", around(48)).order("starts_at"),
    supabase.from("tasks")
      .select("id, title, status, due_date, origin_type, origin_id, projects!inner(name)")
      .eq("workspace_id", workspace.id).eq("assignee_id", userId).is("deleted_at", null)
      .is("projects.deleted_at", null).is("projects.archived_at", null)
      .neq("status", "done").or(`due_date.is.null,due_date.lte.${weekEnd}`).order("due_date").order("position"),
    supabase.from("next_steps")
      .select("meeting_id, meetings!inner(title, starts_at, projects!inner(id))")
      .eq("workspace_id", workspace.id).is("task_id", null)
      .eq("meetings.created_by", userId).eq("meetings.status", "done").is("meetings.deleted_at", null)
      .is("meetings.projects.deleted_at", null).is("meetings.projects.archived_at", null),
    count("projects"),
    count("meetings"),
    count("workspace_members"),
    role === "owner"
      ? supabase.from("invites").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id)
          .is("accepted_at", null).is("revoked_at", null).gt("expires_at", now.toISOString())
      : null,
  ]);
  const failed = [meetingRows, taskRows, stepRows, projectTotal, meetingTotal, memberTotal].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  const meetings = meetingRows.data!.filter(
    (m) => today(tz, new Date(m.starts_at)) === day && m.meeting_participants.some((p) => p.user_id === userId),
  );

  // RN-013 / RN-026: chip label and link, "excluída" when the origin is gone.
  const origins = await getOrigins(supabase, taskRows.data!, tz);

  const tasks: DayTask[] = taskRows.data!.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    project: (t.projects as unknown as { name: string }).name,
    dueLabel: t.due_date ? relativeDay(t.due_date, day) : "",
    group: dueState(t.due_date, t.status, day) ?? (t.due_date ? "week" : "nodate"),
    origin: { type: t.origin_type, ...origins[t.id] },
  }));

  const pending = new Map<string, { title: string; count: number }>();
  for (const s of stepRows.data!) {
    const entry = pending.get(s.meeting_id) ?? { title: (s.meetings as unknown as Meeting).title, count: 0 };
    entry.count++;
    pending.set(s.meeting_id, entry);
  }

  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(now));
  const greeting = hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";
  // T-04: the third balloon points at the sample meeting, when onboarding created one.
  const sample = tour
    ? (await supabase.from("meetings").select("id").eq("workspace_id", workspace.id).eq("title", "Reunião de exemplo")
        .is("deleted_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle()).data
    : null;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const steps = [
    { done: (projectTotal.count ?? 0) > 0, text: "Criar o primeiro projeto", href: "/projetos?novo=1" },
    { done: (meetingTotal.count ?? 0) > 0, text: "Marcar a primeira reunião", href: "/reunioes?novo=1" },
    ...(role === "owner" ? [{ done: (memberTotal.count ?? 0) > 1, text: "Convidar alguém da equipe", href: "/configuracoes/membros" }] : []),
  ];
  const groupSize = (g: DayTask["group"]) => tasks.filter((t) => t.group === g).length;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{greeting}, {(profile.data?.full_name ?? email).split(" ")[0]}</h1>
          <p className="mt-1 text-base text-muted">
            {plural(groupSize("today"), "tarefa", "tarefas")} para hoje ·{" "}
            {plural(groupSize("overdue"), "atrasada", "atrasadas")} · {plural(meetings.length, "reunião", "reuniões")}
          </p>
        </div>
        <p className="badge border border-border bg-surface !text-sm text-muted first-letter:uppercase">
          <span aria-hidden className="size-2 rounded-full bg-accent" />
          {new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(now)}
        </p>
      </header>

      {steps.some((s) => !s.done) && (
        <section aria-labelledby="first-steps" className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="first-steps" className="font-title text-lg font-semibold">Primeiros passos</h2>
            <p className="text-muted">{steps.filter((s) => s.done).length} de {steps.length}</p>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.text}>
                <Link
                  href={s.href}
                  aria-label={s.done ? `${s.text} (feito)` : s.text}
                  className={`flex h-full items-center gap-3 rounded-lg border p-3 transition-colors ${s.done ? "border-border text-subtle" : "border-primary/30 bg-primary-soft font-semibold hover:border-primary"}`}
                >
                  <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${s.done ? "border-success bg-success text-white" : "border-primary/40"}`}>
                    {s.done && <Check size={14} />}
                  </span>
                  <span className={s.done ? "line-through" : ""}>{s.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!!inviteTotal?.count && (
        <div className="card flex flex-wrap items-center gap-3 p-4">
          <p className="min-w-0 flex-1 basis-60">
            {inviteTotal.count === 1 ? "1 convite ainda não foi aceito." : `${inviteTotal.count} convites ainda não foram aceitos.`}{" "}
            <span className="text-muted">O Harpis não envia e-mail: mande o link a cada pessoa.</span>
          </p>
          <Link href="/configuracoes/membros" className="btn-secondary">Ver convites</Link>
        </div>
      )}

      {[...pending].slice(0, 3).map(([id, p]) => (
        <div key={id} className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/30 bg-warning-soft p-4">
          <TriangleAlert size={20} aria-hidden className="text-warning" />
          <p className="min-w-0 flex-1 basis-60">
            <strong>Pendências de reunião:</strong>{" "}
            {p.count === 1 ? "1 próximo passo" : `${p.count} próximos passos`} da “{p.title}” ainda não{" "}
            {p.count === 1 ? "virou" : "viraram"} tarefa.
          </p>
          <Link href={`/reunioes/${id}`} className="btn-secondary">Revisar</Link>
          <ActionForm action={createAllTasks}>
            <input type="hidden" name="meeting" value={id} />
            <button className="btn-primary">Criar todas</button>
          </ActionForm>
        </div>
      ))}
      {pending.size > 3 && (
        <Link href="/reunioes" className="block text-primary hover:underline">
          + {plural(pending.size - 3, "reunião", "reuniões")} com pendências
        </Link>
      )}

      <Day
        workspaceId={workspace.id}
        tasks={tasks}
        empty={!tasks.length && !meetings.length && !pending.size}
        meetings={meetings.length === 0 ? <p className="empty-note">Nenhuma reunião hoje.</p> : (
          <ul className="space-y-2">
            {meetings.map((m) => {
              return (
                <li key={m.id} className={`card flex gap-3 p-3 ${m.status === "in_progress" ? "!border-primary" : ""}`}>
                  <time dateTime={m.starts_at} className="font-semibold">
                    {new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date(m.starts_at))}
                  </time>
                  <div className="min-w-0 flex-1">
                    <Link href={`/reunioes/${m.id}`} className="break-words font-semibold hover:underline">{m.title}</Link>
                    <p className="text-xs text-subtle">
                      {(m.projects as unknown as { name: string }).name} · {plural(m.meeting_participants.length, "pessoa", "pessoas")}
                    </p>
                    <StatusBadge status={m.status as Status} />
                  </div>
                  <Link href={`/reunioes/${m.id}`} className="btn-secondary self-center" aria-label={`Abrir ${m.title}`}>Abrir</Link>
                </li>
              );
            })}
          </ul>
        )}
      />
      {tarefa && <Detail id={tarefa} />}
      {tour && <Tour sampleHref={sample ? `/reunioes/${sample.id}` : null} />}
    </div>
  );
}
