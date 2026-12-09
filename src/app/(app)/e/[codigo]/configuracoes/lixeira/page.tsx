import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { ActionForm } from "@/components/shell/action-form";
import { getContext, getMembers } from "@/lib/context";
import { purgeItem, restoreItem } from "../actions";
import { daysLeft } from "../utils";

export const metadata: Metadata = { title: "Lixeira" };

const KINDS = [
  ["projects", "name", "Projeto"],
  ["meetings", "title", "Reunião"],
  ["tasks", "title", "Tarefa"],
  ["documents", "title", "Documento"],
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ restaurado?: string; projeto?: string }> }) {
  const [query, { supabase, workspace, role, userId }] = await Promise.all([searchParams, getContext()]);
  const owner = role === "owner";
  // ponytail: expired items are only hidden; a scheduled database job should delete them.
  const cutoff = new Date(new Date().getTime() - 30 * 86_400_000).toISOString();
  const [members, results] = await Promise.all([
    getMembers(workspace.id),
    Promise.all(KINDS.map(([table, column]) =>
      supabase.from(table).select(`id, ${column}, deleted_at, deleted_by`)
        .eq("workspace_id", workspace.id).gt("deleted_at", cutoff))),
  ]);
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  const items = results.flatMap((r, i) => {
    const [table, column, kind] = KINDS[i];
    return (r.data as unknown as Record<string, string>[]).map((row) => ({
      table, kind, id: row.id, label: row[column], deletedAt: row.deleted_at, deletedBy: row.deleted_by,
    }));
  }).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));

  const project = query.projeto && /^[0-9a-f-]{36}$/i.test(query.projeto)
    ? (await supabase.from("projects").select("name").eq("id", query.projeto).maybeSingle()).data
    : null;
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: workspace.timezone, dateStyle: "short", timeStyle: "short" });

  return (
    <>
      <h1 className="page-title">Lixeira</h1>
      <p className="text-muted">Itens excluídos podem ser restaurados por 30 dias.</p>
      {query.restaurado && (
        <p role="status" className="rounded-lg bg-success-soft p-3">
          ✓ Item restaurado.{project && ` O projeto ${project.name} também foi restaurado.`}
        </p>
      )}
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-subtle">
          <Trash2 aria-hidden />
          <p>A lixeira está vazia.</p>
        </div>
      ) : (
        <ul className="card divide-y divide-border">
          {items.map((item) => {
            const left = daysLeft(item.deletedAt);
            const hidden = (
              <>
                <input type="hidden" name="table" value={item.table} />
                <input type="hidden" name="id" value={item.id} />
              </>
            );
            return (
              <li key={item.id} className="flex flex-wrap items-center gap-2 p-3">
                <div className="min-w-0 flex-1 basis-52">
                  <p className="break-words"><span className="badge bg-surface-alt">{item.kind}</span> {item.label}</p>
                  <p className="text-xs text-subtle">
                    excluído por {members.find((m) => m.id === item.deletedBy)?.name ?? "desconhecido"} em{" "}
                    {date.format(new Date(item.deletedAt))} · apagado de vez em {left} {left === 1 ? "dia" : "dias"}
                  </p>
                </div>
                {(owner || item.deletedBy === userId) && (
                  <ActionForm action={restoreItem}>
                    {hidden}
                    <button className="btn-secondary">Restaurar</button>
                  </ActionForm>
                )}
                {owner && (
                  <ActionForm action={purgeItem} confirm={
                    item.table === "projects"
                      ? `Apagar de vez o projeto “${item.label}” e todas as reuniões, tarefas e documentos dele? Não dá para desfazer.`
                      : `Apagar “${item.label}” de vez? Não dá para desfazer.`
                  }>
                    {hidden}
                    <button className="btn-ghost text-danger">Apagar agora</button>
                  </ActionForm>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
