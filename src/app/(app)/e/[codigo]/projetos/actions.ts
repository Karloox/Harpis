"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getContext } from "@/lib/context";
import { STATUSES, type Status } from "@/lib/tasks";

export type Result = { error?: string; id?: string };
type Context = Awaited<ReturnType<typeof getContext>>;

/** Runs an action body, turning thrown errors into a message the screen can show. */
async function run(body: (ctx: Context) => Promise<string | void>): Promise<Result> {
  const ctx = await getContext();
  try {
    const id = await body(ctx);
    revalidatePath("/", "layout");
    return { id: id ?? undefined };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    return { error: (e as Error).message };
  }
}

function check<T>({ data, error }: { data: T; error: { message: string; code?: string } | null }): T {
  if (error) throw new Error(error.code === "23505" ? "Já existe um projeto com esse nome." : error.message);
  return data;
}

const id = z.guid("Identificador inválido.");
const status = z.enum(STATUSES);
const title = z.string().trim()
  .min(3, "O título precisa ter pelo menos 3 caracteres.")
  .max(140, "O título pode ter no máximo 140 caracteres.");
const assignee = z.guid().nullable();
const due = z.iso.date("Data inválida.").nullable();

const project = z.object({
  name: z.string().trim()
    .min(2, "O nome precisa ter pelo menos 2 caracteres.")
    .max(60, "O nome pode ter no máximo 60 caracteres."),
  description: z.string().trim().max(200, "A descrição pode ter no máximo 200 caracteres."),
});

// RN-006 is not enforced by the database, so every write goes through these two.
async function openProject({ supabase, workspace }: Context, projectId: string) {
  const data = check(await supabase.from("projects").select("archived_at")
    .eq("id", id.parse(projectId)).eq("workspace_id", workspace.id).is("deleted_at", null).maybeSingle());
  if (!data) throw new Error("Projeto não encontrado.");
  if (data.archived_at) throw new Error("Projeto arquivado é somente leitura.");
}

async function openTask(ctx: Context, taskId: string) {
  const data = check(await ctx.supabase.from("tasks")
    .select("id, project_id, title, description, status, assignee_id, due_date")
    .eq("id", id.parse(taskId)).eq("workspace_id", ctx.workspace.id).is("deleted_at", null).maybeSingle());
  if (!data) throw new Error("Tarefa não encontrada.");
  await openProject(ctx, data.project_id);
  return data;
}

async function checkAssignee({ supabase, workspace }: Context, userId: string | null | undefined) {
  if (!userId) return;
  const data = check(await supabase.from("workspace_members").select("user_id")
    .eq("workspace_id", workspace.id).eq("user_id", userId).maybeSingle());
  if (!data) throw new Error("O responsável precisa ser um membro do workspace.");
}

async function endOfColumn({ supabase }: Context, projectId: string, column: Status) {
  const data = check(await supabase.from("tasks").select("position")
    .eq("project_id", projectId).eq("status", column).is("deleted_at", null)
    .order("position", { ascending: false }).limit(1).maybeSingle());
  return (data?.position ?? 0) + 1024;
}

// ---------- Projects ----------

export async function saveProject(projectId: string | null, input: z.input<typeof project>) {
  return run(async (ctx) => {
    const { name, description } = project.parse(input);
    const values = { name, description: description || null };
    if (projectId) {
      await openProject(ctx, projectId);
      check(await ctx.supabase.from("projects").update(values).eq("id", projectId));
      return projectId;
    }
    return check(await ctx.supabase.from("projects")
      .insert({ ...values, workspace_id: ctx.workspace.id, created_by: ctx.userId })
      .select("id").single())!.id as string;
  });
}

/** Archive and delete are owner only (RN-002); RLS lets any member update, so it is checked here. */
async function ownerUpdate(projectId: string, values: (ctx: Context) => Record<string, string | null>) {
  return run(async (ctx) => {
    if (ctx.role !== "owner") throw new Error("Só o Dono pode fazer isso.");
    check(await ctx.supabase.from("projects").update(values(ctx))
      .eq("id", id.parse(projectId)).eq("workspace_id", ctx.workspace.id));
  });
}

export async function setArchived(projectId: string, archived: boolean) {
  return ownerUpdate(projectId, () => ({ archived_at: archived ? new Date().toISOString() : null }));
}

export async function setProjectDeleted(projectId: string, deleted: boolean) {
  return ownerUpdate(projectId, ({ userId }) => ({
    deleted_at: deleted ? new Date().toISOString() : null,
    deleted_by: deleted ? userId : null,
  }));
}

// ---------- Tasks ----------

const newTask = z.object({
  projectId: id,
  title,
  status: status.default("todo"),
  assigneeId: assignee.default(null),
  dueDate: due.default(null),
});

export async function createTask(input: z.input<typeof newTask>) {
  return run(async (ctx) => {
    const t = newTask.parse(input);
    await openProject(ctx, t.projectId);
    await checkAssignee(ctx, t.assigneeId);
    // origin_type stays at the database default, "manual" (RN-013).
    return check(await ctx.supabase.from("tasks").insert({
      workspace_id: ctx.workspace.id,
      project_id: t.projectId,
      title: t.title,
      status: t.status,
      assignee_id: t.assigneeId,
      due_date: t.dueDate,
      position: await endOfColumn(ctx, t.projectId, t.status),
    }).select("id").single())!.id as string;
  });
}

const positions = z.array(z.object({ id, position: z.number() })).min(1).max(2000);

/** Drag and drop. `updates` has the moved card, plus its column when it had to be renumbered. */
export async function moveTask(taskId: string, to: Status, updates: { id: string; position: number }[]) {
  return run(async (ctx) => {
    const column = status.parse(to);
    const task = await openTask(ctx, taskId);
    // ponytail: one request per row and no transaction; use an RPC if renumbering gets frequent.
    for (const u of positions.parse(updates)) {
      check(await ctx.supabase.from("tasks")
        .update(u.id === task.id ? { status: column, position: u.position } : { position: u.position })
        .eq("id", u.id).eq("project_id", task.project_id));
    }
  });
}

const patch = z.object({
  title,
  status,
  assignee_id: assignee,
  due_date: due,
  description: z.string().max(10_000, "Descrição longa demais.").nullable(),
}).partial();

export async function updateTask(taskId: string, input: z.input<typeof patch>) {
  return run(async (ctx) => {
    const values = patch.parse(input);
    const task = await openTask(ctx, taskId);
    await checkAssignee(ctx, values.assignee_id);
    const moved = values.status && values.status !== task.status;
    check(await ctx.supabase.from("tasks").update({
      ...values,
      ...(moved && { position: await endOfColumn(ctx, task.project_id, values.status!) }),
    }).eq("id", task.id));
  });
}

export async function deleteTask(taskId: string) {
  return run(async (ctx) => {
    const task = await openTask(ctx, taskId);
    check(await ctx.supabase.from("tasks")
      .update({ deleted_at: new Date().toISOString(), deleted_by: ctx.userId }).eq("id", task.id));
  });
}

export async function restoreTask(taskId: string) {
  return run(async (ctx) => {
    const data = check(await ctx.supabase.from("tasks").select("project_id")
      .eq("id", id.parse(taskId)).eq("workspace_id", ctx.workspace.id).maybeSingle());
    if (!data) throw new Error("Tarefa não encontrada.");
    await openProject(ctx, data.project_id);
    check(await ctx.supabase.from("tasks").update({ deleted_at: null, deleted_by: null }).eq("id", taskId));
  });
}

export async function duplicateTask(taskId: string) {
  return run(async (ctx) => {
    const t = await openTask(ctx, taskId);
    const copy = check(await ctx.supabase.from("tasks").insert({
      workspace_id: ctx.workspace.id,
      project_id: t.project_id,
      title: `${t.title.slice(0, 132)} (cópia)`,
      description: t.description,
      status: t.status,
      assignee_id: t.assignee_id,
      due_date: t.due_date,
      position: await endOfColumn(ctx, t.project_id, t.status),
    }).select("id").single())!;
    const items = check(await ctx.supabase.from("task_checklist_items")
      .select("text, done, position").eq("task_id", t.id));
    if (items?.length)
      check(await ctx.supabase.from("task_checklist_items").insert(items.map((i) => ({ ...i, task_id: copy.id }))));
    return copy.id as string;
  });
}

export async function addComment(taskId: string, text: string) {
  return run(async (ctx) => {
    const body = z.string().trim().min(1, "Escreva o comentário.").max(2000, "Comentário longo demais.").parse(text);
    const task = await openTask(ctx, taskId);
    check(await ctx.supabase.from("task_events").insert({
      workspace_id: ctx.workspace.id, task_id: task.id, actor_id: ctx.userId, kind: "comment", payload: { text: body },
    }));
  });
}

// ---------- Checklist ----------

const itemText = z.string().trim().min(1, "Escreva o item.").max(200, "O item pode ter no máximo 200 caracteres.");

export async function addChecklistItem(taskId: string, text: string) {
  return run(async (ctx) => {
    const value = itemText.parse(text);
    const task = await openTask(ctx, taskId);
    const last = check(await ctx.supabase.from("task_checklist_items").select("position")
      .eq("task_id", task.id).order("position", { ascending: false }).limit(1).maybeSingle());
    check(await ctx.supabase.from("task_checklist_items")
      .insert({ task_id: task.id, text: value, position: (last?.position ?? 0) + 1 }));
  });
}

/** `done: null` removes the item. */
export async function setChecklistItem(taskId: string, itemId: string, done: boolean | null) {
  return run(async (ctx) => {
    const value = z.boolean().nullable().parse(done);
    const task = await openTask(ctx, taskId);
    const table = ctx.supabase.from("task_checklist_items");
    const query = value === null ? table.delete() : table.update({ done: value });
    check(await query.eq("id", id.parse(itemId)).eq("task_id", task.id));
  });
}
