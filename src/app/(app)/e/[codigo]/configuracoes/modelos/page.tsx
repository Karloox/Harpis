import { FileText, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import type { Metadata } from "next";
import Link from "@/components/ws-link";
import { ActionForm } from "@/components/shell/action-form";
import { getContext } from "@/lib/context";
import { createTemplate, restoreTemplate } from "../actions";
import { countSections } from "../utils";

export const metadata: Metadata = { title: "Modelos" };

export default async function Page() {
  const { supabase, workspace, role } = await getContext();
  const owner = role === "owner";
  const { data, error } = await supabase.from("templates")
    .select("id, name, content, base_template_id, updated_at, documents(count)")
    .eq("workspace_id", workspace.id).is("documents.deleted_at", null).order("created_at").order("name");
  if (error) throw new Error(error.message);

  return (
    <>
      <h1 className="page-title">Modelos</h1>
      {!owner && <p className="rounded-lg bg-info-soft p-3">Só o Dono do workspace pode alterar isto.</p>}
      <p className="text-muted">Alterar um modelo não muda os documentos já criados com ele.</p>

      {data.length === 0 ? <EmptyState icon={FileText}>Nenhum modelo ainda.</EmptyState> : (
        <ul className="card divide-y divide-border">
          {data.map((t) => {
            const sections = countSections(t.content);
            const uses = (t.documents as unknown as { count: number }[])[0]?.count ?? 0;
            return (
              <li key={t.id} className="flex flex-wrap items-center gap-2 p-3">
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-xs text-subtle">
                    {sections} {sections === 1 ? "seção" : "seções"} · {uses} {uses === 1 ? "documento" : "documentos"} · editado em{" "}
                    {new Intl.DateTimeFormat("pt-BR", { timeZone: workspace.timezone }).format(new Date(t.updated_at))}
                  </p>
                </div>
                {owner && <Link href={`/configuracoes/modelos/${t.id}`} className="btn-secondary">Editar</Link>}
                {owner && t.base_template_id && (
                  <ActionForm action={restoreTemplate} confirm={`Restaurar “${t.name}” para o padrão do sistema? Suas alterações serão perdidas.`}>
                    <input type="hidden" name="id" value={t.id} />
                    <button className="btn-ghost">Restaurar padrão</button>
                  </ActionForm>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {owner && (
        <section className="card p-4">
          <h2 className="section-title mb-3">Novo modelo</h2>
          <ActionForm action={createTemplate} className="space-y-3">
            <div>
              <label className="label" htmlFor="nome">Nome</label>
              <input id="nome" name="name" className="input" required minLength={2} maxLength={60} />
            </div>
            <div>
              <label className="label" htmlFor="base">Começar de</label>
              <select id="base" name="from" className="input">
                <option value="">Em branco</option>
                {data.map((t) => <option key={t.id} value={t.id}>Cópia de {t.name}</option>)}
              </select>
            </div>
            <button className="btn-primary"><Plus size={16} aria-hidden /> Novo modelo</button>
          </ActionForm>
        </section>
      )}
    </>
  );
}
