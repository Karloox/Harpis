import { TaskPanel, type TaskDetail } from "@/components/tasks/task-panel";
import { getContext, getMembers } from "@/lib/context";
import { today } from "@/lib/dates";
import { TASK_COLUMNS, type Task } from "@/lib/tasks";
import { getOrigins } from "@/lib/tasks-origin";

/** T-11 over Meu dia (`/inicio?tarefa=<id>`). */
export async function Detail({ id }: { id: string }) {
  const { supabase, workspace } = await getContext();
  const { data } = await supabase.from("tasks")
    .select(`${TASK_COLUMNS}, description, projects!inner(id, name, archived_at)`)
    .eq("id", id).eq("workspace_id", workspace.id).is("deleted_at", null).is("projects.deleted_at", null)
    .maybeSingle();
  if (!data) return <p role="alert" className="error">Tarefa não encontrada. Ela pode ter sido excluída.</p>;
  const task = data as unknown as Task & {
    description: string | null;
    projects: { id: string; name: string; archived_at: string | null };
  };
  const [checklist, events, members, origins] = await Promise.all([
    supabase.from("task_checklist_items").select("id, text, done").eq("task_id", task.id).order("position"),
    supabase.from("task_events").select("id, actor_id, kind, payload, created_at").eq("task_id", task.id).order("created_at"),
    getMembers(workspace.id),
    getOrigins(supabase, [task], workspace.timezone),
  ]);
  for (const result of [checklist, events]) if (result.error) throw new Error(result.error.message);

  return (
    <TaskPanel
      key={task.id}
      task={{ ...task, checklist: checklist.data!, events: events.data! as TaskDetail["events"] }}
      origin={origins[task.id]}
      project={task.projects}
      members={members}
      day={today(workspace.timezone)}
      timeZone={workspace.timezone}
      readOnly={!!task.projects.archived_at}
    />
  );
}
