"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { problem, zonedToUtc, type Op } from "@/components/meetings/lib";
import { getContext } from "@/lib/context";
import { inviteHash, newInviteToken } from "@/lib/invite-token";

type Result = { error?: string };

const id = z.uuid();
const position = z.number().int().min(0);
const agenda = z.array(z.object({ text: z.string().max(500), level: z.number().int().min(0).max(1) })).max(200);

const opSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("title"), value: z.string() }),
  z.object({ kind: z.literal("agenda"), value: agenda }),
  z.object({ kind: z.literal("decision"), row: z.object({ id, text: z.string(), position }) }),
  z.object({
    kind: z.literal("step"),
    row: z.object({
      id,
      text: z.string(),
      assignee_id: id.nullable(),
      due_date: z.iso.date().nullable(),
      decision_id: id.nullable(),
      position,
    }),
  }),
]);

const newMeeting = z.object({
  title: z.string().trim().min(2, "O título precisa ter de 2 a 120 caracteres.").max(120, "O título precisa ter de 2 a 120 caracteres."),
  projectId: z.uuid("Escolha um projeto."),
  start: z.iso.datetime({ local: true, error: "Escolha a data e a hora de início." }),
  duration: z.number("Informe a duração.").int().min(5, "A duração vai de 5 a 600 minutos.").max(600, "A duração vai de 5 a 600 minutos."),
  participants: z.array(id).max(100),
  agenda,
  openNow: z.boolean(),
});

const ARCHIVED = "Projeto arquivado: somente leitura.";

async function memberIds(ctx: Awaited<ReturnType<typeof getContext>>) {
  const { data, error } = await ctx.supabase.from("workspace_members").select("user_id").eq("workspace_id", ctx.workspace.id);
  if (error) throw new Error(error.message);
  return new Set<string>(data.map((m) => m.user_id));
}

/** The meeting, only if it is in this workspace, not deleted and (RN-006) its project is writable. */
async function guard(meetingId: string) {
  const ctx = await getContext();
  const { data, error } = await ctx.supabase
    .from("meetings")
    .select("id, status, created_by, projects!inner(archived_at, deleted_at)")
    .eq("id", id.parse(meetingId))
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .is("projects.deleted_at", null)
    .maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "Reunião não encontrada." };
  if ((data.projects as unknown as { archived_at: string | null }).archived_at) return { error: ARCHIVED };
  return { ctx, meeting: data };
}

export async function createMeeting(input: z.input<typeof newMeeting>): Promise<Result & { id?: string }> {
  const ctx = await getContext();
  const parsed = newMeeting.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;

  const { data: project } = await ctx.supabase
    .from("projects")
    .select("archived_at")
    .eq("id", v.projectId)
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!project) return { error: "Projeto não encontrado." };
  if (project.archived_at) return { error: ARCHIVED };

  const members = await memberIds(ctx);
  const { data: meeting, error } = await ctx.supabase
    .from("meetings")
    .insert({
      workspace_id: ctx.workspace.id,
      project_id: v.projectId,
      title: v.title,
      starts_at: zonedToUtc(v.start.slice(0, 16), ctx.workspace.timezone),
      duration_min: v.duration,
      status: v.openNow ? "in_progress" : "scheduled",
      agenda: v.agenda,
      created_by: ctx.userId,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const rows = [...new Set(v.participants)].filter((u) => members.has(u)).map((user_id) => ({ meeting_id: meeting.id, user_id }));
  if (rows.length) {
    const { error: participantsError } = await ctx.supabase.from("meeting_participants").insert(rows);
    if (participantsError) {
      // Undo, so that trying again does not create a second meeting.
      await ctx.supabase.from("meetings").update({ deleted_at: new Date().toISOString(), deleted_by: ctx.userId }).eq("id", meeting.id);
      return { error: participantsError.message };
    }
  }
  revalidatePath("/e/[codigo]/reunioes", "page");
  return { id: meeting.id };
}

export async function rescheduleMeeting(meetingId: string, start: string, duration: number): Promise<Result> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  if (g.meeting.status !== "scheduled") return { error: "Só dá para remarcar uma reunião que ainda não começou." };
  const parsed = newMeeting.pick({ start: true, duration: true }).safeParse({ start, duration });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await g.ctx.supabase.from("meetings")
    .update({ starts_at: zonedToUtc(parsed.data.start.slice(0, 16), g.ctx.workspace.timezone), duration_min: parsed.data.duration })
    .eq("id", meetingId);
  revalidatePath("/e/[codigo]/reunioes", "page");
  return { error: error?.message };
}

/** Autosave (T-15). Idempotent: the browser chooses item ids, so a retry never duplicates. */
export async function saveMinutes(meetingId: string, input: Op): Promise<Result> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  const { supabase, workspace } = g.ctx;
  const parsed = opSchema.safeParse(input);
  if (!parsed.success) return { error: "Dados inválidos." };
  const op = parsed.data;
  const invalid = problem(op);
  if (invalid) return { error: invalid };

  if (op.kind === "title" || op.kind === "agenda") {
    const change = op.kind === "title" ? { title: op.value.trim() } : { agenda: op.value };
    const { error } = await supabase.from("meetings").update(change).eq("id", meetingId);
    return { error: error?.message };
  }

  const table = op.kind === "decision" ? "decisions" : "next_steps";
  if (op.kind === "step") {
    const { assignee_id, decision_id } = op.row;
    if (assignee_id && !(await memberIds(g.ctx)).has(assignee_id)) {
      const { data } = await supabase.from("next_steps").select("assignee_id").eq("id", op.row.id).maybeSingle();
      if (data?.assignee_id !== assignee_id) return { error: "Essa pessoa não faz parte do workspace." };
    }
    if (decision_id) {
      const { data } = await supabase.from("decisions").select("id").eq("id", decision_id).eq("meeting_id", meetingId).maybeSingle();
      if (!data) return { error: "Termine de escrever a decisão ligada a este próximo passo." };
    }
  }

  const { id: rowId, ...fields } = op.row;
  fields.text = fields.text.trim();
  let update = supabase.from(table).update(fields).eq("id", rowId).eq("meeting_id", meetingId);
  if (op.kind === "step") update = update.is("task_id", null);
  const { data: updated, error } = await update.select("id");
  if (error) return { error: error.message };
  if (updated.length) return {};

  const { error: insertError } = await supabase
    .from(table)
    .insert({ id: rowId, ...fields, meeting_id: meetingId, workspace_id: workspace.id });
  // Duplicate key: the row exists but the update skipped it because it already is a task.
  if (insertError?.code === "23505" && op.kind === "step") return { error: "Este próximo passo já virou tarefa. Edite na tarefa." };
  return { error: insertError?.message };
}

export async function removeItem(meetingId: string, kind: "decision" | "step", itemId: string): Promise<Result> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  const { supabase } = g.ctx;
  id.parse(itemId);
  if (kind === "decision") {
    // RN-013: a task must keep pointing at the decision it came from.
    const { count, error } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("origin_type", "decision")
      .eq("origin_id", itemId);
    if (error) return { error: error.message };
    if (count) return { error: "Esta decisão já deu origem a uma tarefa e não pode ser excluída." };
    const { error: deleteError } = await supabase.from("decisions").delete().eq("id", itemId).eq("meeting_id", meetingId);
    return { error: deleteError?.message };
  }
  const { error } = await supabase.from("next_steps").delete().eq("id", itemId).eq("meeting_id", meetingId).is("task_id", null);
  return { error: error?.message };
}

export async function setParticipant(meetingId: string, userId: string, present: boolean): Promise<Result> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  id.parse(userId);
  const table = g.ctx.supabase.from("meeting_participants");
  if (present && !(await memberIds(g.ctx)).has(userId)) return { error: "Essa pessoa não faz parte do workspace." };
  const { error } = present
    ? await table.upsert({ meeting_id: meetingId, user_id: userId }, { ignoreDuplicates: true })
    : await table.delete().eq("meeting_id", meetingId).eq("user_id", userId);
  return { error: error?.message };
}

/** RN-009. */
export async function changeStatus(meetingId: string, action: "start" | "conclude" | "reopen"): Promise<Result> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  const [from, to] = {
    start: ["scheduled", "in_progress"],
    conclude: ["in_progress", "done"],
    reopen: ["done", "in_progress"],
  }[z.enum(["start", "conclude", "reopen"]).parse(action)];
  if (action === "reopen" && g.ctx.role !== "owner" && g.meeting.created_by !== g.ctx.userId) {
    return { error: "Só o autor da reunião ou o Dono pode reabrir." };
  }
  const { error } = await g.ctx.supabase.from("meetings").update({ status: to }).eq("id", meetingId).eq("status", from);
  revalidatePath("/e/[codigo]/reunioes", "page");
  return { error: error?.message };
}

/** RN-010: one next step, or every complete one when `stepId` is null. */
export async function createTasks(
  meetingId: string,
  stepId: string | null,
): Promise<Result & { links?: { id: string; task_id: string }[] }> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  const { supabase } = g.ctx;
  if (stepId) {
    const { data } = await supabase.from("next_steps").select("id").eq("id", id.parse(stepId)).eq("meeting_id", meetingId).maybeSingle();
    if (!data) return { error: "Próximo passo não encontrado." };
  }
  const { error } = stepId
    ? await supabase.rpc("create_task_from_next_step", { p_next_step: stepId })
    : await supabase.rpc("create_tasks_from_meeting", { p_meeting: meetingId });
  if (error) return { error: error.message };
  const { data, error: readError } = await supabase
    .from("next_steps")
    .select("id, task_id")
    .eq("meeting_id", meetingId)
    .not("task_id", "is", null);
  if (readError) return { error: readError.message };
  return { links: data as { id: string; task_id: string }[] };
}

/** RN-026: goes to the trash. Tasks created from it stay. */
export async function deleteMeeting(meetingId: string): Promise<Result> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  const { error } = await g.ctx.supabase
    .from("meetings")
    .update({ deleted_at: new Date().toISOString(), deleted_by: g.ctx.userId })
    .eq("id", meetingId);
  revalidatePath("/e/[codigo]/reunioes", "page");
  return { error: error?.message };
}

/* ---------- link de leitura da ata (migração 007) ---------- */

export type Share = { id: string; created_at: string; expires_at: string };

/** Só o autor da reunião ou o Dono; a ata precisa estar concluída. O código só existe nesta resposta. */
export async function shareMinutes(meetingId: string, days: 7 | 30 | 90): Promise<Result & { token?: string }> {
  const g = await guard(meetingId);
  if (!g.ctx) return { error: g.error };
  if (g.meeting.status !== "done") return { error: "A ata precisa estar concluída para compartilhar." };
  if (g.ctx.role !== "owner" && g.meeting.created_by !== g.ctx.userId) {
    return { error: "Só o autor da reunião ou o Dono pode compartilhar." };
  }
  const token = newInviteToken();
  const { error } = await g.ctx.supabase.from("meeting_shares").insert({
    workspace_id: g.ctx.workspace.id,
    meeting_id: meetingId,
    token_hash: inviteHash(token),
    expires_at: new Date(Date.now() + z.union([z.literal(7), z.literal(30), z.literal(90)]).parse(days) * 86_400_000).toISOString(),
  });
  if (error) return { error: error.message };
  revalidatePath("/e/[codigo]/reunioes", "page");
  return { token };
}

export async function revokeShare(shareId: string): Promise<Result> {
  const { supabase } = await getContext();
  const { data, error } = await supabase.from("meeting_shares")
    .update({ revoked_at: new Date().toISOString() }).eq("id", id.parse(shareId)).is("revoked_at", null).select("id");
  if (error) return { error: error.message };
  if (!data.length) return { error: "Só o autor da reunião ou o Dono pode revogar." };
  revalidatePath("/e/[codigo]/reunioes", "page");
  return {};
}

/** Links ainda válidos desta reunião. */
export async function listShares(meetingId: string): Promise<Share[]> {
  const { supabase, workspace } = await getContext();
  const { data, error } = await supabase.from("meeting_shares").select("id, created_at, expires_at")
    .eq("workspace_id", workspace.id).eq("meeting_id", id.parse(meetingId)).is("revoked_at", null).gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}
