import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { wallClock, type AgendaItem, type Decision, type Status, type Step } from "@/components/meetings/lib";
import { Minutes } from "@/components/meetings/minutes";
import { Previous, type PreviousMeeting } from "@/components/meetings/previous";
import { getContext, getMembers } from "@/lib/context";
import { today } from "@/lib/dates";

/** T-15. */
export const metadata: Metadata = { title: "Ata" };

export default async function MeetingPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ criadas?: string; restam?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase, userId, role, workspace } = await getContext();
  const tz = workspace.timezone;

  const [meeting, decisions, steps, members] = await Promise.all([
    supabase
      .from("meetings")
      .select("title, status, agenda, starts_at, duration_min, created_by, projects!inner(id, name, archived_at), meeting_participants(user_id)")
      .eq("id", id)
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .is("projects.deleted_at", null)
      .maybeSingle(),
    supabase.from("decisions").select("id, text, position, created_by, created_at").eq("meeting_id", id).order("position").order("created_at"),
    supabase.from("next_steps").select("id, text, assignee_id, due_date, decision_id, position, task_id").eq("meeting_id", id).order("position").order("created_at"),
    getMembers(workspace.id),
  ]);
  const failure = meeting.error ?? decisions.error ?? steps.error;
  if (failure) throw new Error(failure.message);
  const m = meeting.data;
  if (!m) notFound();

  const project = m.projects as unknown as { id: string; name: string; archived_at: string | null };
  const day = today(tz);
  const start = new Date(m.starts_at);
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "short", day: "2-digit", month: "2-digit" }).format(start);
  const clock = (d: Date) => wallClock(d, tz).slice(11);
  const status = m.status as Status;

  // Se a consulta falhar, a ata abre sem o bloco.
  const before = await supabase
    .from("meetings")
    .select("id, title, starts_at, next_steps!inner(id, text, assignee_id, position, tasks(id, status, assignee_id, deleted_at))")
    .eq("workspace_id", workspace.id)
    .eq("project_id", project.id)
    .lt("starts_at", m.starts_at)
    .is("deleted_at", null)
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (before.error) console.error("previous meeting:", before.error.message);
  const previous = before.data as unknown as (PreviousMeeting & { starts_at: string }) | null;

  // Vindo de "Criar todas" no Meu dia, quando sobrou passo sem responsável ou prazo.
  const made = Math.max(Math.trunc(Number(query.criadas)) || 0, 0);
  const left = Math.max(Math.trunc(Number(query.restam)) || 0, 0);

  return (
    <>
    {left > 0 && (
      <p role="status" className="mb-4 rounded-lg bg-warning-soft p-3 text-warning print:hidden">
        {made === 1 ? "1 tarefa criada" : `${made} tarefas criadas`}. {left === 1 ? "Falta 1 próximo passo" : `Faltam ${left} próximos passos`}: preencha quem faz e o prazo.
      </p>
    )}
    <Minutes
      key={id}
      meetingId={id}
      previous={previous && (
        <Previous
          meeting={previous}
          when={new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit" }).format(new Date(previous.starts_at))}
          projectId={project.id}
          members={members}
          open={status !== "done"}
        />
      )}
      userId={userId}
      workspace={workspace}
      project={{ id: project.id, name: project.name }}
      archived={!!project.archived_at}
      canReopen={role === "owner" || m.created_by === userId}
      askToStart={status === "scheduled" && !project.archived_at && wallClock(start, tz).slice(0, 10) === day}
      today={day}
      when={`${date} · ${clock(start)}–${clock(new Date(start.getTime() + m.duration_min * 60_000))}`}
      startsLocal={wallClock(start, tz).slice(0, 16)}
      duration={m.duration_min}
      author={members.find((x) => x.id === m.created_by)?.name ?? "Ex-membro"}
      members={members}
      meeting={{ title: m.title, status, agenda: m.agenda as AgendaItem[] }}
      participants={m.meeting_participants.map((p) => p.user_id)}
      decisions={decisions.data as Decision[]}
      steps={steps.data as Step[]}
    />
    </>
  );
}
