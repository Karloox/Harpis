"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/shell/action-form";
import { getContext, wsHref } from "@/lib/context";
import { inviteHash, newInviteToken } from "@/lib/invite-token";
import { daysLeft } from "./utils";

const OWNER_ONLY = { error: "Só o Dono do workspace pode alterar isto" };
const name = z.string().trim().min(2, "Use de 2 a 60 caracteres").max(60, "Use de 2 a 60 caracteres");
// ponytail: images live as small PNG data URLs in the row; move to a Storage bucket when one exists.
const png = z.string().startsWith("data:image/png;base64,").max(700_000, "Imagem grande demais");

function parse<T extends z.ZodType>(schema: T, form: FormData): { data?: z.output<T>; error?: string } {
  const result = schema.safeParse(Object.fromEntries(form));
  return result.success ? { data: result.data } : { error: result.error.issues[0].message };
}

function done(error: { message: string } | null, ok = "Salvo"): ActionState {
  if (error) return { error: error.message };
  refresh();
  return { ok };
}

/* ---------- T-22 workspace (RN-024) ---------- */

export async function saveIdentity(_: ActionState, form: FormData) {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(z.object({
    name,
    brand_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use uma cor no formato #RRGGBB"),
    logo_url: png.or(z.literal("")).optional(),
  }), form);
  if (!input.data) return input;
  const { logo_url, ...values } = input.data;
  const { error } = await supabase.from("workspaces")
    .update(logo_url === undefined ? values : { ...values, logo_url: logo_url || null })
    .eq("id", workspace.id);
  return done(error);
}

export async function savePreferences(_: ActionState, form: FormData) {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const timezone = String(form.get("timezone"));
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: timezone });
  } catch {
    return { error: "Fuso horário inválido" };
  }
  const { error } = await supabase.from("workspaces").update({ timezone }).eq("id", workspace.id);
  return done(error);
}

export async function deleteWorkspace(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  if (form.get("confirm") !== workspace.name) return { error: "Digite o nome do workspace exatamente como ele é" };
  const { error } = await supabase.from("workspaces").delete().eq("id", workspace.id);
  if (error) return { error: error.message };
  redirect("/inicio");
}

/* ---------- T-23 members and invites (RN-002, RN-003) ---------- */

export async function invite(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, workspace, role, userId } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(z.object({
    emails: z.string()
      .transform((s) => [...new Set(s.split(/[,;\s]+/).filter(Boolean).map((e) => e.toLowerCase()))])
      .pipe(z.array(z.email("Há um e-mail inválido na lista")).min(1, "Informe pelo menos um e-mail").max(20, "No máximo 20 por vez")),
    role: z.enum(["member", "owner"]),
  }), form);
  if (!input.data) return { error: input.error };
  // A new invite replaces any pending one for the same address.
  const old = await supabase.from("invites").update({ revoked_at: new Date().toISOString() })
    .eq("workspace_id", workspace.id).in("email", input.data.emails).is("accepted_at", null).is("revoked_at", null);
  if (old.error) return { error: old.error.message };
  const { role: invitedRole, emails } = input.data;
  const links = emails.map((email) => ({ email, token: newInviteToken() }));
  const { error } = await supabase.from("invites").insert(links.map(({ email, token }) => ({
    workspace_id: workspace.id, email, role: invitedRole, invited_by: userId, token_hash: inviteHash(token),
  })));
  const state = done(error, "Convites criados. Copie os links agora: eles não aparecem de novo.");
  return error ? state : { ...state, links };
}

export async function changeInvite(_: ActionState, form: FormData) {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(z.object({ id: z.uuid(), do: z.enum(["renew", "cancel"]) }), form);
  if (!input.data) return input;
  const now = new Date();
  // RN-003: a new token invalidates the previous link.
  const token = newInviteToken();
  const renew = {
    token_hash: inviteHash(token),
    expires_at: new Date(now.getTime() + 7 * 86_400_000).toISOString(),
    created_at: now.toISOString(),
  };
  const { data, error } = await supabase.from("invites")
    .update(input.data.do === "renew" ? renew : { revoked_at: now.toISOString() })
    .eq("id", input.data.id).eq("workspace_id", workspace.id).is("accepted_at", null)
    .select("email");
  if (input.data.do === "cancel") return done(error, "Convite cancelado");
  const state = done(error, "Link novo gerado. Copie agora: ele não aparece de novo.");
  return error || !data?.length ? state : { ...state, links: [{ email: data[0].email as string, token }] };
}

export async function changeMember(_: ActionState, form: FormData) {
  const { supabase, workspace, role, userId } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(z.object({ user: z.uuid(), do: z.enum(["owner", "member", "remove"]) }), form);
  if (!input.data) return input;
  const { user, do: change } = input.data;
  if (user === userId) return { error: "Peça a outro Dono para alterar o seu acesso" };
  const members = supabase.from("workspace_members");
  // A database trigger takes the removed person off their tasks and next steps.
  const { error } = change === "remove"
    ? await members.delete().eq("workspace_id", workspace.id).eq("user_id", user)
    : await members.update({ role: change }).eq("workspace_id", workspace.id).eq("user_id", user);
  return done(error, change === "remove" ? "Pessoa removida" : "Salvo");
}

/* ---------- T-24 templates (RN-023, RN-024) ---------- */

export async function createTemplate(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(z.object({ name, from: z.uuid().or(z.literal("")) }), form);
  if (!input.data) return { error: input.error };
  let content: unknown = { type: "doc", content: [{ type: "paragraph" }] };
  if (input.data.from) {
    const source = await supabase.from("templates").select("content")
      .eq("id", input.data.from).eq("workspace_id", workspace.id).single();
    if (source.error) return { error: source.error.message };
    content = source.data.content;
  }
  const { data, error } = await supabase.from("templates")
    .insert({ workspace_id: workspace.id, kind: "custom", name: input.data.name, content }).select("id").single();
  if (error) return { error: error.message };
  redirect(await wsHref(`/configuracoes/modelos/${data.id}`));
}

export async function saveTemplate(_: ActionState, form: FormData) {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(z.object({ id: z.uuid(), name, content: z.string().max(500_000) }), form);
  if (!input.data) return input;
  let content;
  try {
    content = z.looseObject({ type: z.literal("doc") }).parse(JSON.parse(input.data.content));
  } catch {
    return { error: "Conteúdo inválido" };
  }
  const { error } = await supabase.from("templates").update({ name: input.data.name, content })
    .eq("id", input.data.id).eq("workspace_id", workspace.id);
  return done(error, "Modelo salvo");
}

export async function restoreTemplate(_: ActionState, form: FormData) {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { error: "Modelo inválido" };
  const copy = await supabase.from("templates").select("base_template_id")
    .eq("id", id.data).eq("workspace_id", workspace.id).single();
  if (copy.error) return { error: copy.error.message };
  const base = await supabase.from("templates").select("name, content")
    .eq("id", copy.data.base_template_id).is("workspace_id", null).single();
  if (base.error) return { error: base.error.message };
  const { error } = await supabase.from("templates").update(base.data).eq("id", id.data).eq("workspace_id", workspace.id);
  return done(error, "Modelo restaurado");
}

/* ---------- T-25 profile ---------- */

export async function saveProfile(_: ActionState, form: FormData) {
  const { supabase, userId } = await getContext();
  const input = parse(z.object({ full_name: name, avatar_url: png.or(z.literal("")).optional() }), form);
  if (!input.data) return input;
  const { avatar_url, full_name } = input.data;
  const { error } = await supabase.from("profiles")
    .update(avatar_url === undefined ? { full_name } : { full_name, avatar_url: avatar_url || null })
    .eq("id", userId);
  return done(error);
}

export async function changeEmail(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await getContext();
  const email = z.email().safeParse(form.get("email"));
  if (!email.success) return { error: "Informe um e-mail válido" };
  const { error } = await supabase.auth.updateUser({ email: email.data });
  return error ? { error: error.message } : { ok: "Enviamos um e-mail de confirmação. A troca vale depois que você confirmar." };
}

export async function changePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, email } = await getContext();
  const password = z.string().min(8, "Use pelo menos 8 caracteres").max(72, "Use no máximo 72 caracteres")
    .safeParse(form.get("password"));
  if (!password.success) return { error: password.error.issues[0].message };
  if (password.data !== form.get("repeat")) return { error: "As senhas não são iguais" };
  // An open session is not enough to take over the account.
  const check = await supabase.auth.signInWithPassword({ email, password: String(form.get("current") ?? "") });
  if (check.error) return { error: "Senha atual incorreta. Se você entra com Google, use \"Esqueci a senha\" para criar uma." };
  const { error } = await supabase.auth.updateUser({ password: password.data });
  return error ? { error: error.message } : { ok: "Senha alterada" };
}

export async function signOut(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await getContext();
  const { error } = await supabase.auth.signOut({ scope: form.get("scope") === "global" ? "global" : "local" });
  if (error) return { error: error.message };
  redirect("/entrar");
}

/* ---------- T-26 trash (RN-026) ---------- */

const trashInput = z.object({ table: z.enum(["projects", "meetings", "tasks", "documents"]), id: z.uuid() });
const restored = { deleted_at: null, deleted_by: null };
const NAME_TAKEN = "Já existe um projeto com esse nome. Renomeie o outro projeto antes de restaurar.";

export async function restoreItem(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, workspace, role, userId } = await getContext();
  const input = parse(trashInput, form);
  if (!input.data) return { error: input.error };
  const { table, id } = input.data;
  const item = await supabase.from(table).select(table === "projects" ? "deleted_at, deleted_by" : "deleted_at, deleted_by, project_id")
    .eq("id", id).eq("workspace_id", workspace.id).not("deleted_at", "is", null).maybeSingle();
  if (item.error) return { error: item.error.message };
  const row = item.data as unknown as { deleted_at: string; deleted_by: string | null; project_id?: string } | null;
  if (!row || daysLeft(row.deleted_at) <= 0) return { error: "Este item não está mais na lixeira" };
  if (role !== "owner" && row.deleted_by !== userId) return { error: "Só quem excluiu ou o Dono pode restaurar" };

  let alsoProject = "";
  if (row.project_id) {
    // Restoring an item brings its project back too.
    const project = await supabase.from("projects").update(restored)
      .eq("id", row.project_id).eq("workspace_id", workspace.id).not("deleted_at", "is", null).select("id");
    if (project.error) return { error: project.error.code === "23505" ? NAME_TAKEN : project.error.message };
    if (project.data.length) alsoProject = `&projeto=${row.project_id}`;
  }
  const { error } = await supabase.from(table).update(restored).eq("id", id).eq("workspace_id", workspace.id);
  // 42501: the database refuses writes inside an archived project (RN-006).
  if (error?.code === "42501") return { error: "O projeto está arquivado. Reative o projeto antes de restaurar." };
  if (error) return { error: error.code === "23505" ? NAME_TAKEN : error.message };
  // The row leaves the list, so the notice travels in the URL.
  redirect(await wsHref(`/configuracoes/lixeira?restaurado=1${alsoProject}`));
}

export async function purgeItem(_: ActionState, form: FormData) {
  const { supabase, workspace, role } = await getContext();
  if (role !== "owner") return OWNER_ONLY;
  const input = parse(trashInput, form);
  if (!input.data) return input;
  const { error } = await supabase.from(input.data.table).delete()
    .eq("id", input.data.id).eq("workspace_id", workspace.id).not("deleted_at", "is", null);
  return done(error, "Apagado");
}
