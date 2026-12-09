"use client";

import { stripWs } from "@/lib/links";
import { FileText, Plus } from "lucide-react";
import Link from "@/components/ws-link";
import { useRouter } from "@/components/ws-link";
import { startTransition, useActionState, useLayoutEffect, useRef } from "react";
import { createDocument } from "@/app/(app)/e/[codigo]/documentos/actions";
import { Modal } from "@/components/modal";

type Props = {
  open: boolean;
  projectId?: string;
  projects: { id: string; name: string }[];
  templates: { id: string; name: string; sections: string[] }[];
};

/** T-18. RN-018: from a template or blank, always inside a project. */
export function NewDocument({ open, projectId, projects, templates }: Props) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createDocument, null);
  // Also runs for the dialog closed below, when we are already on the new document.
  const close = () => { if (stripWs(window.location.pathname) === "/documentos") router.replace("/documentos"); };
  // Next keeps a left page alive but hidden; an open modal there would block the next one.
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => () => form.current?.closest("dialog")?.close(), []);
  const cards = [...templates, { id: "", name: "Em branco", sections: [] as string[] }];

  return (
    <Modal open={open} onClose={close} title="Novo documento">
      {projects.length === 0 ? (
        <p>
          Crie um projeto antes do primeiro documento. <Link className="text-primary underline" href="/projetos?novo=1">Novo projeto</Link>
        </p>
      ) : (
        // onSubmit instead of action=: React would clear the typed title after an error.
        <form
          ref={form}
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => action(data));
          }}
        >
          <div>
            <label className="label" htmlFor="project">Projeto</label>
            <select id="project" name="project" className="input" defaultValue={projects.some((p) => p.id === projectId) ? projectId : projects[0].id}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="label">Modelo</legend>
            <div className="grid grid-cols-2 gap-2">
              {cards.map((t, i) => (
                <label key={t.id} className="card cursor-pointer p-2 has-checked:border-primary has-checked:bg-primary-soft">
                  <span className="flex items-start gap-1 font-semibold">
                    <input type="radio" name="template" value={t.id} defaultChecked={i === 0} className="mt-1.5" />
                    {t.id ? <FileText size={14} className="mt-1 shrink-0" aria-hidden /> : <Plus size={14} className="mt-1 shrink-0" aria-hidden />}
                    {t.name}
                  </span>
                  <span className="mt-1 line-clamp-4 text-xs text-muted">{t.sections.join(" · ")}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="title">Título</label>
            <input id="title" name="title" className="input" required minLength={2} maxLength={140} />
          </div>
          {state && <p role="alert" className="error">{state.error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={close}>Cancelar</button>
            <button className="btn-primary" disabled={pending}>Criar</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
