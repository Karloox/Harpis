import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContext } from "@/lib/context";
import { TemplateEditor } from "./editor";

export const metadata: Metadata = { title: "Editando modelo" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { supabase, workspace, role }] = await Promise.all([params, getContext()]);
  if (role !== "owner") notFound();
  const { data } = await supabase.from("templates").select("id, name, content")
    .eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!data) notFound();
  return <TemplateEditor key={data.id} template={data} company={workspace.name} logo={workspace.logo_url} />;
}
