import type { Metadata } from "next";
import { Board } from "@/components/tasks/board";
import { TaskPanel, type TaskDetail } from "@/components/tasks/task-panel";
import { getMembers } from "@/lib/context";
import { today } from "@/lib/dates";
import { TASK_COLUMNS, type Task } from "@/lib/tasks";
import { getOrigins, selectAll } from "@/lib/tasks-origin";
import { getProject } from "../get-project";

export const metadata: Metadata = { title: "Quadro" };

export default async function BoardPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tarefa?: string }>;
}) {
  const { project, supabase, workspace } = await getProject((await params).id);
  const { tarefa } = await searchParams;
  const [tasks, members] = await Promise.all([
    selectAll<Task>((from, to) =>
      supabase.from("tasks").select(TASK_COLUMNS).eq("project_id", project.id).is("deleted_at", null)
        .order("id").range(from, to),
    ),
    getMembers(workspace.id),
  ]);
  const origins = await getOrigins(supabase, tasks, workspace.timezone);

  let detail: TaskDetail | undefined;
  const open = tasks.find((t) => t.id === tarefa);
  if (open) {
    const [description, checklist, events] = await Promise.all([
      supabase.from("tasks").select("description").eq("id", open.id).single(),
      supabase.from("task_checklist_items").select("id, text, done").eq("task_id", open.id).order("position"),
      supabase.from("task_events").select("id, actor_id, kind, payload, created_at").eq("task_id", open.id)
        .order("created_at"),
    ]);
    for (const result of [description, checklist, events]) if (result.error) throw new Error(result.error.message);
    detail = {
      ...open,
      description: description.data!.description,
      checklist: checklist.data!,
      events: events.data! as TaskDetail["events"],
    };
  }

  const shared = {
    members,
    day: today(workspace.timezone),
    timeZone: workspace.timezone,
    readOnly: !!project.archived_at,
  };
  return (
    <>
      {tarefa && !open && <p role="alert" className="error mb-2">Tarefa não encontrada. Ela pode ter sido excluída.</p>}
      <Board key={project.id} projectId={project.id} tasks={tasks} origins={origins} {...shared} />
      {detail && <TaskPanel key={detail.id} task={detail} origin={origins[detail.id]} project={project} {...shared} />}
    </>
  );
}
