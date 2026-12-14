import { Plus } from "lucide-react";
import Form from "next/form";
import { LiveFilter } from "@/components/live-filter";
import Link from "@/components/ws-link";
import { DocumentList, type DocumentFilters } from "@/components/documents/document-list";
import { asDoc, headingsOf } from "@/components/documents/format";
import { NewDocument } from "@/components/documents/new-document";
import { getContext, wsHref } from "@/lib/context";

export const metadata = { title: "Documentos" };

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  const filters: DocumentFilters = {
    projeto: one("projeto"),
    modelo: one("modelo"),
    status: one("status"),
    q: one("q"),
    ordem: one("ordem"),
  };

  const { supabase, workspace } = await getContext();
  const [projects, templates] = await Promise.all([
    supabase.from("projects").select("id, name, archived_at").eq("workspace_id", workspace.id).is("deleted_at", null).order("name"),
    supabase.from("templates").select("id, name, content").eq("workspace_id", workspace.id).order("created_at"),
  ]);
  const error = projects.error ?? templates.error;
  if (error) throw new Error(error.message);

  const select = (name: keyof DocumentFilters, label: string, options: [string, string][]) => (
    <div>
      <label className="label" htmlFor={`f-${name}`}>{label}</label>
      <select id={`f-${name}`} name={name} className="input" defaultValue={filters[name] ?? ""}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );

  const formAction = await wsHref("/documentos");
  return (
    <div className="space-y-6">
      <header className="page-header">
        <h1 className="page-title">Documentos</h1>
        <Link href="/documentos?novo=1" className="btn-primary"><Plus size={16} aria-hidden /> Novo documento</Link>
      </header>

      {/* No key: remounting on every change would drop the cursor while typing. */}
      <Form action={formAction} className="grid grid-cols-2 items-end gap-2 md:flex md:flex-wrap">
        <div className="col-span-2">
          <label className="label" htmlFor="f-q">Buscar por título</label>
          <input id="f-q" name="q" type="search" className="input" defaultValue={filters.q} />
        </div>
        {select("projeto", "Projeto", [["", "Todos"], ...projects.data!.map((p): [string, string] => [p.id, p.name])])}
        {select("modelo", "Modelo", [["", "Todos"], ...templates.data!.map((t): [string, string] => [t.id, t.name]), ["branco", "Em branco"]])}
        {select("status", "Status", [["", "Todos"], ["draft", "Rascunho"], ["published", "Publicado"]])}
        {select("ordem", "Ordenar por", [["", "Última atualização"], ["titulo", "Título"]])}
        <LiveFilter />
      </Form>

      <DocumentList filters={filters} />

      <NewDocument
        open={one("novo") === "1"}
        projectId={filters.projeto}
        projects={projects.data!.filter((p) => !p.archived_at)}
        templates={templates.data!.map((t) => ({ id: t.id, name: t.name, sections: headingsOf(asDoc(t.content)).map((h) => h.text) }))}
      />
    </div>
  );
}
