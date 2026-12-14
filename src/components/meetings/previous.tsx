import Link from "@/components/ws-link";
import { STATUS_LABEL, type Status } from "@/lib/tasks";

export type PreviousMeeting = {
  id: string;
  title: string;
  next_steps: {
    id: string;
    text: string;
    assignee_id: string | null;
    position: number;
    tasks: { id: string; status: Status; assignee_id: string | null; deleted_at: string | null } | null;
  }[];
};

/** Só leitura: o que ficou combinado na reunião anterior do mesmo projeto e como está. */
export function Previous({ meeting, when, projectId, members, open }: {
  meeting: PreviousMeeting;
  when: string;
  projectId: string;
  members: { id: string; name: string }[];
  open: boolean;
}) {
  const steps = [...meeting.next_steps].sort((a, b) => a.position - b.position);
  const pending = steps.filter((s) => s.tasks?.status !== "done").length;
  return (
    <details open={open} className="card p-4">
      <summary className="cursor-pointer font-semibold">
        Da última reunião deste projeto{" "}
        <span className="font-normal text-subtle">
          ({pending ? `${pending} em aberto` : "tudo feito"})
        </span>
      </summary>
      <p className="mt-2 text-xs text-muted">
        <Link href={`/reunioes/${meeting.id}`} className="text-primary hover:underline">{meeting.title}</Link> · {when}
      </p>
      <ul className="mt-2 divide-y divide-border">
        {steps.map((s) => {
          const task = s.tasks && !s.tasks.deleted_at ? s.tasks : null;
          const who = members.find((m) => m.id === (task ? task.assignee_id : s.assignee_id))?.name;
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
              {task ? (
                <Link href={`/projetos/${projectId}/quadro?tarefa=${task.id}`} className="min-w-40 flex-1 hover:underline">{s.text}</Link>
              ) : (
                <span className="min-w-40 flex-1">{s.text}</span>
              )}
              <span className="text-xs text-subtle">{who ?? "sem responsável"}</span>
              <span className={`badge ${task?.status === "done" ? "bg-success-soft text-success" : "bg-surface-alt text-muted"}`}>
                {task ? STATUS_LABEL[task.status] : s.tasks ? "Tarefa excluída" : "Não virou tarefa"}
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
