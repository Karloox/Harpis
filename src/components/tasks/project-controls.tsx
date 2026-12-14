"use client";

import { stripWs } from "@/lib/links";
import { Ellipsis, Plus } from "lucide-react";
import Link from "@/components/ws-link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRouter } from "@/components/ws-link";
import { useState, useTransition } from "react";
import { saveProject, setArchived, setProjectDeleted } from "@/app/(app)/e/[codigo]/projetos/actions";
import { Modal } from "@/components/modal";
import { toast } from "./toast";

type Project = { id: string; name: string; description: string | null; archived_at: string | null };

/** T-08, also used to edit. */
function ProjectForm({ project, onDone }: { project?: Project; onDone: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => {
          const result = await saveProject(project?.id ?? null, {
            name: String(form.get("name")),
            description: String(form.get("description")),
          });
          if (result.error) return setError(result.error);
          onDone(); // close first: Cache Components keeps this route (and its modal) alive, hidden
          if (!project) router.push(`/projetos/${result.id}/quadro`);
        });
      }}
    >
      <label className="block">
        <span className="label">Nome</span>
        <input name="name" className="input" required minLength={2} maxLength={60} defaultValue={project?.name} autoFocus />
      </label>
      <label className="block">
        <span className="label">Descrição (opcional)</span>
        <textarea name="description" className="input" maxLength={200} rows={3} defaultValue={project?.description ?? ""} />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onDone}>Cancelar</button>
        <button className="btn-primary" disabled={pending}>{project ? "Salvar" : "Criar projeto"}</button>
      </div>
    </form>
  );
}

/** Button plus modal; `/projetos?novo=1` opens it too. */
export function NewProject() {
  const router = useRouter();
  const pathname = stripWs(usePathname());
  const fromUrl = useSearchParams().get("novo") === "1";
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    if (fromUrl) router.replace(pathname);
  };
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <Plus size={16} aria-hidden /> Novo projeto
      </button>
      <Modal open={open || fromUrl} onClose={close} title="Novo projeto">
        <ProjectForm onDone={close} />
      </Modal>
    </>
  );
}

export function ProjectMenu({ project, isOwner }: { project: Project; isOwner: boolean }) {
  const router = useRouter();
  const pathname = stripWs(usePathname());
  const [editing, setEditing] = useState(false);
  const archived = !!project.archived_at;
  if (!isOwner && archived) return null;

  async function archive() {
    const { error } = await setArchived(project.id, !archived);
    toast(error ?? (archived ? "Projeto reativado." : "Projeto arquivado."));
  }
  async function remove() {
    const { error } = await setProjectDeleted(project.id, true);
    if (error) return toast(error);
    if (pathname !== "/projetos") router.push("/projetos");
    toast("Projeto excluído.", async () => {
      const undone = await setProjectDeleted(project.id, false);
      if (undone.error) toast(undone.error);
    });
  }

  const item = "btn-ghost w-full justify-start";
  return (
    <>
      <details
        data-menu
        className="relative"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) e.currentTarget.open = false;
        }}
      >
        <summary className="btn-ghost list-none px-2" aria-label={`Ações do projeto ${project.name}`}>
          <Ellipsis size={16} aria-hidden />
        </summary>
        <div className="card absolute right-0 z-10 w-40 p-1 shadow-float">
          {!archived && <button type="button" className={item} onClick={() => setEditing(true)}>Editar</button>}
          {isOwner && (
            <>
              <button type="button" className={item} onClick={archive}>{archived ? "Reativar" : "Arquivar"}</button>
              <button type="button" className={`${item} text-danger`} onClick={remove}>Excluir</button>
            </>
          )}
        </div>
      </details>
      <Modal open={editing} onClose={() => setEditing(false)} title="Editar projeto">
        <ProjectForm project={project} onDone={() => setEditing(false)} />
      </Modal>
    </>
  );
}

export function Reactivate({ projectId }: { projectId: string }) {
  return (
    <button
      type="button"
      className="btn-secondary"
      onClick={async () => {
        const { error } = await setArchived(projectId, false);
        if (error) toast(error);
      }}
    >
      Reativar
    </button>
  );
}

/** Meetings and documents live in their own screens, filtered by project. */
export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = stripWs(usePathname());
  const tabs = [
    ["Visão geral", `/projetos/${projectId}`],
    ["Quadro", `/projetos/${projectId}/quadro`],
    ["Reuniões", `/reunioes?projeto=${projectId}`],
    ["Documentos", `/documentos?projeto=${projectId}`],
  ];
  return (
    <nav aria-label="Seções do projeto" className="mb-4 flex gap-4 overflow-x-auto border-b border-border">
      {tabs.map(([label, href]) => (
        <Link
          key={label}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="border-b-2 border-transparent py-2 whitespace-nowrap text-muted aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
