"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { asDoc, taskTitle } from "@/components/documents/format";
import { getContext, wsHref } from "@/lib/context";

const META = "status, version_major, version_minor, updated_at, project_id";
export type Meta = {
  status: "draft" | "published";
  version_major: number;
  version_minor: number;
  updated_at: string;
  project_id: string;
};

const id = z.uuid();
const title = z.string().trim().min(2, "O título precisa ter de 2 a 140 caracteres").max(140);
// Server Actions accept 1 MB per request by default.
const MAX_CONTENT = 900_000;

type Context = Awaited<ReturnType<typeof getContext>>;
const fail = (error: string) => ({ ok: false as const, error });

/** RN-006: the project must be live and not archived. */
async function openProject({ supabase, workspace }: Context, projectId: string) {
  const { data } = await supabase
    .from("projects")
    .select("archived_at")
    .eq("id", projectId)
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return "Projeto não encontrado";
  if (data.archived_at) return "Projeto arquivado é somente leitura";
  return null;
}

async function editable(documentId: string) {
  const context = await getContext();
  const { data, error } = await context.supabase
    .from("documents")
    .select(`id, title, content, template_id, ${META}`)
    .eq("id", id.parse(documentId))
    .eq("workspace_id", context.workspace.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) return fail(error.message);
  if (!data) return fail("Documento não encontrado ou excluído");
  const blocked = await openProject(context, data.project_id);
  if (blocked) return fail(blocked);
  return { ok: true as const, ...context, doc: data };
}

export async function createDocument(_: unknown, form: FormData) {
  const context = await getContext();
  const input = z
    .object({ project: id, template: z.union([id, z.literal("")]), title })
    .safeParse(Object.fromEntries(form));
  if (!input.success) {
    const issue = input.error.issues[0];
    return fail(issue.path[0] === "title" ? "O título precisa ter de 2 a 140 caracteres" : "Escolha o projeto e o modelo");
  }
  const { project, template, title: name } = input.data;
  const blocked = await openProject(context, project);
  if (blocked) return fail(blocked);

  let content: unknown = null;
  if (template) {
    const { data } = await context.supabase
      .from("templates")
      .select("content")
      .eq("id", template)
      .eq("workspace_id", context.workspace.id)
      .maybeSingle();
    if (!data) return fail("Modelo não encontrado");
    content = data.content;
  }
  const { data, error } = await context.supabase
    .from("documents")
    .insert({
      workspace_id: context.workspace.id,
      project_id: project,
      template_id: template || null,
      title: name,
      content: asDoc(content),
    })
    .select("id")
    .single();
  if (error) return fail(error.message);
  revalidatePath("/e/[codigo]/documentos", "page");
  redirect(await wsHref(`/documentos/${data.id}`));
}

/** `base` is the updated_at the client last saw: a newer row is never overwritten silently. */
export async function saveDocument(input: { id: string; title: string; content: string; base: string }) {
  const parsed = z
    .object({ id, title, content: z.string().max(MAX_CONTENT, "Documento grande demais para salvar. Remova uma imagem."), base: z.string() })
    .safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  let content;
  try {
    content = z.looseObject({ type: z.literal("doc") }).parse(JSON.parse(parsed.data.content));
  } catch {
    return fail("Conteúdo inválido");
  }
  const found = await editable(parsed.data.id);
  if (!found.ok) return found;
  const { data, error } = await found.supabase
    .from("documents")
    .update({ title: parsed.data.title, content })
    .eq("id", found.doc.id)
    .eq("updated_at", parsed.data.base)
    .select(META)
    .maybeSingle();
  if (error) return fail(error.message);
  if (!data) {
    return { ok: false as const, error: "Este documento foi alterado em outro lugar.", conflict: found.doc.updated_at as string };
  }
  revalidatePath("/e/[codigo]/documentos/[id]", "page");
  return { ok: true as const, meta: data as Meta };
}

export async function publishDocument(documentId: string, note: string) {
  const found = await editable(documentId);
  if (!found.ok) return found;
  const text = z.string().trim().max(500).safeParse(note);
  if (!text.success) return fail("A nota pode ter até 500 caracteres");
  const { error } = await found.supabase.rpc("publish_document", { p_document: found.doc.id, p_note: text.data || null });
  if (error) return fail(error.message);
  const { data, error: readError } = await found.supabase.from("documents").select(META).eq("id", found.doc.id).single();
  if (readError) return fail(readError.message);
  revalidatePath("/e/[codigo]/documentos/[id]", "page");
  return { ok: true as const, meta: data as Meta };
}

export async function moveDocument(documentId: string, projectId: string) {
  const found = await editable(documentId);
  if (!found.ok) return found;
  const blocked = await openProject(found, id.parse(projectId));
  if (blocked) return fail(blocked);
  const { data, error } = await found.supabase
    .from("documents")
    .update({ project_id: projectId })
    .eq("id", found.doc.id)
    .select(META)
    .single();
  if (error) return fail(error.message);
  revalidatePath("/e/[codigo]/documentos", "layout");
  return { ok: true as const, meta: data as Meta };
}

export async function duplicateDocument(documentId: string) {
  const found = await editable(documentId);
  if (!found.ok) return found;
  const { doc, supabase, workspace } = found;
  const { data, error } = await supabase
    .from("documents")
    .insert({
      workspace_id: workspace.id,
      project_id: doc.project_id,
      template_id: doc.template_id,
      title: `${doc.title.slice(0, 132)} (cópia)`,
      content: doc.content,
    })
    .select("id")
    .single();
  if (error) return fail(error.message);
  revalidatePath("/e/[codigo]/documentos", "page");
  return { ok: true as const, id: data.id as string };
}

/** RN-026: goes to the trash. */
export async function deleteDocument(documentId: string) {
  const found = await editable(documentId);
  if (!found.ok) return found;
  const { error } = await found.supabase
    .from("documents")
    .update({ deleted_at: new Date().toISOString(), deleted_by: found.userId })
    .eq("id", found.doc.id);
  if (error) return fail(error.message);
  revalidatePath("/e/[codigo]/documentos", "layout");
  return { ok: true as const };
}

/** RN-022. The full excerpt is kept as description; it also places the marker. */
export async function createTaskFromDocument(documentId: string, excerpt: string) {
  const text = z.string().trim().max(5000, "Selecione um trecho menor").safeParse(excerpt);
  if (!text.success) return fail(text.error.issues[0].message);
  const name = taskTitle(text.data);
  if (name.length < 3) return fail("Selecione pelo menos 3 caracteres");
  const found = await editable(documentId);
  if (!found.ok) return found;
  const { error } = await found.supabase.from("tasks").insert({
    workspace_id: found.workspace.id,
    project_id: found.doc.project_id,
    title: name,
    description: text.data,
    origin_type: "document",
    origin_id: found.doc.id,
  });
  if (error) return fail(error.message);
  revalidatePath("/e/[codigo]/documentos/[id]", "page");
  return { ok: true as const, title: name };
}
