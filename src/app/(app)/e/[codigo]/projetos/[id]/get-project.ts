import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { getContext } from "@/lib/context";

export const getProject = cache(async (id: string) => {
  const context = await getContext();
  if (!z.guid().safeParse(id).success) notFound();
  const { data, error } = await context.supabase
    .from("projects")
    .select("id, name, description, archived_at")
    .eq("id", id)
    .eq("workspace_id", context.workspace.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return { ...context, project: data };
});
