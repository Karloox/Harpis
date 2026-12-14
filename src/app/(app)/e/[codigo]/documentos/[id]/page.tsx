import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DocumentEditor } from "@/components/documents/document-editor";
import { asDoc } from "@/components/documents/format";
import { getContext, getMembers } from "@/lib/context";

export const metadata: Metadata = { title: "Documento" };

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase, workspace } = await getContext();

  const [doc, projects, versions, tasks, members] = await Promise.all([
    supabase
      .from("documents")
      .select("id, title, content, status, version_major, version_minor, updated_at, project_id, created_by")
      .eq("id", id)
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase.from("projects").select("id, name, archived_at").eq("workspace_id", workspace.id).is("deleted_at", null).order("name"),
    supabase
      .from("document_versions")
      .select("id, version, title, content, note, published_by, published_at")
      .eq("document_id", id)
      .order("published_at", { ascending: false }),
    supabase
      .from("tasks")
      .select("id, project_id, title, description, status")
      .eq("origin_type", "document")
      .eq("origin_id", id)
      .is("deleted_at", null),
    getMembers(workspace.id),
  ]);
  const error = doc.error ?? projects.error ?? versions.error ?? tasks.error;
  if (error) throw new Error(error.message);
  // A document of a deleted project is in the trash with it.
  const row = doc.data;
  if (!row || !projects.data!.some((p) => p.id === row.project_id)) notFound();

  const name = (userId: string | null) => members.find((m) => m.id === userId)?.name ?? "Ex-membro";

  return (
    <DocumentEditor
      key={row.id}
      doc={{ ...row, content: asDoc(row.content) }}
      workspace={workspace}
      author={name(row.created_by)}
      projects={projects.data!.map((p) => ({ id: p.id, name: p.name, archived: !!p.archived_at }))}
      versions={versions.data!.map((v) => ({ ...v, content: asDoc(v.content), author: name(v.published_by) }))}
      tasks={tasks.data!}
    />
  );
}
