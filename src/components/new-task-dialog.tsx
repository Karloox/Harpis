"use client";

import { stripWs } from "@/lib/links";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createTask } from "@/app/(app)/e/[codigo]/projetos/actions";
import { Modal } from "@/components/modal";
import { createClient } from "@/lib/supabase/client";
import { STATUS_LABEL, STATUSES, type Status } from "@/lib/tasks";

const LAST_PROJECT = "harpis:ultimo-projeto";
type Option = { id: string; name: string };

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

async function loadOptions() {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // same "first workspace joined" rule as getContext
  const { workspace_id } = unwrap(
    await supabase.from("workspace_members").select("workspace_id")
      .eq("user_id", auth?.claims.sub ?? "").order("joined_at").limit(1).single(),
  );
  const projects: Option[] = unwrap(
    await supabase.from("projects").select("id, name").eq("workspace_id", workspace_id)
      .is("deleted_at", null).is("archived_at", null).order("name"),
  );
  const ids = unwrap(await supabase.from("workspace_members").select("user_id").eq("workspace_id", workspace_id));
  const members: Option[] = unwrap(
    await supabase.from("profiles").select("id, name:full_name").in("id", ids.map((m) => m.user_id)).order("full_name"),
  );
  return { projects, members };
}

function Form({ onClose }: { onClose: () => void }) {
  const pathname = stripWs(usePathname());
  const [options, setOptions] = useState<Awaited<ReturnType<typeof loadOptions>>>();
  const [project, setProject] = useState("");
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [due, setDue] = useState("");
  const [status, setStatus] = useState<Status>("todo");
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [pending, setPending] = useState(false);

  useEffect(() => {
    loadOptions().then(
      (loaded) => {
        setOptions(loaded);
        const open = pathname.match(/^\/projetos\/([^/]+)/)?.[1];
        const preferred = [open, localStorage.getItem(LAST_PROJECT)].find((id) => loaded.projects.some((p) => p.id === id));
        setProject(preferred ?? loaded.projects[0]?.id ?? "");
      },
      (e: Error) => setMessage({ error: e.message }),
    );
  }, [pathname]);

  if (!options)
    return message.error ? <p role="alert" className="error">{message.error}</p> : <p role="status">Carregando…</p>;
  if (!options.projects.length)
    return (
      <>
        <p className="mb-4">Crie um projeto antes de adicionar tarefas.</p>
        <button type="button" className="btn-secondary" onClick={onClose}>Fechar</button>
      </>
    );

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const another = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "outra";
        setPending(true);
        setMessage({});
        const { error } = await createTask({
          projectId: project, title, status, assigneeId: assignee || null, dueDate: due || null,
        });
        setPending(false);
        if (error) return setMessage({ error });
        localStorage.setItem(LAST_PROJECT, project);
        if (!another) return onClose();
        setTitle("");
        setMessage({ ok: "Tarefa criada." });
      }}
    >
      <label className="block">
        <span className="label">Título</span>
        <input className="input" required minLength={3} maxLength={140} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="block">
        <span className="label">Projeto</span>
        <select className="input" value={project} onChange={(e) => setProject(e.target.value)}>
          {options.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label">Responsável</span>
        <select className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">Sem responsável</option>
          {options.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="label">Prazo</span>
          <input type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Coluna</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </label>
      </div>
      {message.error && <p role="alert" className="error">{message.error}</p>}
      <p role="status" className="text-xs text-success">{message.ok}</p>
      {/* reversed so "Criar" is first in the DOM (what Enter submits) and still sits on the right */}
      <div className="flex flex-row-reverse flex-wrap gap-2">
        <button className="btn-primary" value="criar" disabled={pending}>Criar</button>
        <button className="btn-secondary" value="outra" disabled={pending}>Criar e adicionar outra</button>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
      </div>
    </form>
  );
}

/** T-12. Origin is always "manual". */
export function NewTaskDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Nova tarefa">
      <Form onClose={onClose} />
    </Modal>
  );
}
