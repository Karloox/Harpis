"use client";

import { Plus } from "lucide-react";
import Link, { useRouter } from "@/components/ws-link";
import { useState, useTransition } from "react";
import { createMeeting } from "@/app/(app)/e/[codigo]/reunioes/actions";
import { Modal } from "@/components/modal";
import { toast } from "@/components/tasks/toast";
import type { Member } from "./lib";

/** T-14. The form state lives outside the Modal, so closing it by accident keeps what was typed. */
export function NewMeeting({ projects, members, userId, defaultStart, defaultProject, openFromUrl, closeHref }: {
  projects: { id: string; name: string }[];
  members: Member[];
  userId: string;
  defaultStart: string;
  defaultProject: string;
  openFromUrl: boolean;
  closeHref: string;
}) {
  const router = useRouter();
  const [clicked, setClicked] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const empty = () => ({
    title: "",
    projectId: projects.some((p) => p.id === defaultProject) ? defaultProject : "",
    start: defaultStart,
    duration: "30",
    participants: [userId],
    agenda: "",
  });
  const [form, setForm] = useState(empty);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  function close() {
    setClicked(false);
    if (openFromUrl) router.replace(closeHref, { scroll: false });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const openNow = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "open";
    setError("");
    startTransition(async () => {
      try {
        const result = await createMeeting({
          title: form.title,
          projectId: form.projectId,
          start: form.start,
          duration: Number(form.duration),
          participants: form.participants,
          // One topic per line; leading spaces make it a sub-topic.
          agenda: form.agenda.split("\n").filter((l) => l.trim()).map((l) => ({ text: l.trim(), level: /^\s/.test(l) ? 1 : 0 })),
          openNow,
        });
        if (result.error) return setError(result.error);
        setForm(empty());
        if (openNow) router.push(`/reunioes/${result.id}`);
        else {
          close();
          router.refresh();
          toast("Reunião criada.", undefined, { href: `/reunioes/${result.id}`, label: "Abrir ata" });
        }
      } catch {
        setError("Não foi possível criar a reunião. Verifique a conexão e tente de novo.");
      }
    });
  }

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setClicked(true)}>
        <Plus size={16} aria-hidden /> Nova reunião
      </button>
      <Modal open={clicked || openFromUrl} onClose={close} title="Nova reunião">
        <form onSubmit={submit} className="space-y-3 text-left">
          <label className="block">
            <span className="label">Título</span>
            <input className="input" required minLength={2} maxLength={120} autoFocus value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">Projeto</span>
            <select className="input" required value={form.projectId} onChange={(e) => set({ projectId: e.target.value })}>
              <option value="">Escolha um projeto</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            {!projects.length && (
              <span className="error">Crie um projeto antes de marcar uma reunião. <Link className="underline" href="/projetos?novo=1">Novo projeto</Link></span>
            )}
          </label>
          <div className="flex flex-wrap gap-3">
            <label className="min-w-48 flex-1">
              <span className="label">Início</span>
              <input type="datetime-local" className="input" required value={form.start} onChange={(e) => set({ start: e.target.value })} />
            </label>
            <label className="w-32">
              <span className="label">Duração (min)</span>
              <input type="number" className="input" required min={5} max={600} value={form.duration} onChange={(e) => set({ duration: e.target.value })} />
            </label>
          </div>
          <fieldset>
            <legend className="label">Participantes</legend>
            <div className="flex max-h-32 flex-wrap gap-x-4 gap-y-1 overflow-y-auto">
              {members.map((m) => (
                <label key={m.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.participants.includes(m.id)}
                    onChange={(e) => set({ participants: e.target.checked ? [...form.participants, m.id] : form.participants.filter((p) => p !== m.id) })}
                  />
                  {m.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="label">Pauta inicial (opcional, um tópico por linha)</span>
            <textarea className="input" rows={3} value={form.agenda} onChange={(e) => set({ agenda: e.target.value })} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={close}>Cancelar</button>
            <button type="submit" value="create" className="btn-secondary" disabled={pending}>Criar</button>
            <button type="submit" value="open" className="btn-primary" disabled={pending}>Criar e abrir ata</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
