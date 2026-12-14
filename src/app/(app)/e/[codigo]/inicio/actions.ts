"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/shell/action-form";
import { getContext, wsHref } from "@/lib/context";

export async function setTaskStatus(id: string, status: "todo" | "doing" | "done") {
  const input = z.object({ id: z.uuid(), status: z.enum(["todo", "doing", "done"]) }).parse({ id, status });
  const { supabase, workspace } = await getContext();
  const { error } = await supabase.from("tasks").update({ status: input.status })
    .eq("id", input.id).eq("workspace_id", workspace.id).is("deleted_at", null);
  // No refresh here: the row stays struck through for 2 s, then the client refreshes.
  return { error: error?.message };
}

/** RN-010/RN-011 "Criar todas": complete steps become tasks; if any is left, go review the meeting. */
export async function createAllTasks(_: ActionState, form: FormData): Promise<ActionState> {
  const meeting = z.uuid().safeParse(form.get("meeting"));
  if (!meeting.success) return { error: "Reunião inválida" };
  const { supabase } = await getContext();
  const { data: created, error } = await supabase.rpc("create_tasks_from_meeting", { p_meeting: meeting.data });
  if (error) return { error: error.message };
  const { count } = await supabase.from("next_steps").select("id", { count: "exact", head: true })
    .eq("meeting_id", meeting.data).is("task_id", null);
  if (count) redirect(await wsHref(`/reunioes/${meeting.data}?criadas=${created}&restam=${count}`));
  refresh();
  return { ok: `${created} tarefa(s) criada(s)` };
}
