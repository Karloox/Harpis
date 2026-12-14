import { FileText, Plus } from "lucide-react";
import Link from "@/components/ws-link";
import { EmptyState } from "@/components/empty-state";
import { getContext, getMembers, wsHref } from "@/lib/context";
import { relativeDay, today } from "@/lib/dates";
import { versionLabel } from "./format";
import { StatusBadge } from "./status-badge";

export type DocumentFilters = {
  projeto?: string;
  modelo?: string; // template id or "branco"
  status?: string;
  q?: string;
  ordem?: string; // "titulo", otherwise last update
};

const isUuid = (v?: string) => !!v && /^[0-9a-f-]{36}$/i.test(v);

/** T-17. Also usable in the project tab: <DocumentList filters={{ projeto: id }} />. */
export async function DocumentList({ filters }: { filters: DocumentFilters }) {
  const { supabase, workspace } = await getContext();
  let query = supabase
    .from("documents")
    .select("id, title, status, version_major, version_minor, updated_at, updated_by, projects!inner(name), templates(name)")
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .is("projects.deleted_at", null);
  if (isUuid(filters.projeto)) query = query.eq("project_id", filters.projeto!);
  if (filters.modelo === "branco") query = query.is("template_id", null);
  else if (isUuid(filters.modelo)) query = query.eq("template_id", filters.modelo!);
  if (filters.status === "draft" || filters.status === "published") query = query.eq("status", filters.status);
  if (filters.q) query = query.ilike("title", `%${filters.q.replace(/[\\%_]/g, "\\$&")}%`);
  const [{ data, error }, members] = await Promise.all([
    filters.ordem === "titulo" ? query.order("title") : query.order("updated_at", { ascending: false }),
    getMembers(workspace.id),
  ]);
  if (error) return <p role="alert" className="error">{error.message}</p>;

  if (data.length === 0) {
    const filtered = filters.modelo || filters.status || filters.q;
    if (filtered) {
      return <p className="text-muted">Nenhum documento com esses filtros. {/* <a>: recarrega para os campos não controlados também limparem. */}<a className="text-primary underline" href={await wsHref("/documentos")}>Limpar filtros</a></p>;
    }
    return (
      <EmptyState icon={FileText} action={<Link className="btn-primary" href={`/documentos?novo=1${isUuid(filters.projeto) ? `&projeto=${filters.projeto}` : ""}`}><Plus size={16} aria-hidden /> Novo documento</Link>}>
        Nenhum documento ainda. Comece por um modelo para manter o padrão da empresa.
      </EmptyState>
    );
  }

  const day = today(workspace.timezone);
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead className="text-muted">
          <tr>{["Título", "Projeto", "Modelo", "Versão", "Atualizado"].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.id} className="border-t border-border hover:bg-surface-alt">
              <td className="px-3 py-2"><Link href={`/documentos/${d.id}`} className="font-semibold hover:underline">{d.title}</Link></td>
              <td className="px-3 py-2">{(d.projects as unknown as { name: string }).name}</td>
              <td className="px-3 py-2">{(d.templates as unknown as { name: string } | null)?.name ?? "Em branco"}</td>
              <td className="px-3 py-2"><StatusBadge status={d.status} version={versionLabel(d)} /></td>
              <td className="px-3 py-2 text-muted">
                {relativeDay(today(workspace.timezone, new Date(d.updated_at)), day)} · {members.find((m) => m.id === d.updated_by)?.name ?? "Ex-membro"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
