"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { verifyRecovery } from "./recovery";
import { inviteToken, wsPath } from "@/lib/links";
import { configured, safeNext } from "./safe-next";

export type FormState = { error?: string; sent?: string; exists?: boolean };

const UNCONFIGURED = "O serviço de contas ainda não está configurado.";
const TOO_MANY = "Muitas tentativas. Espere alguns minutos e tente de novo.";
const NAME = "O nome precisa ter de 2 a 60 caracteres.";

const email = z.email("Informe um e-mail válido.");
const password = z
  .string()
  .min(8, "A senha precisa ter no mínimo 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.");

// Supabase only honours redirect URLs on the project's allow list.
async function callbackUrl(next: string) {
  const origin = (await headers()).get("origin");
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const input = z
    .object({ email, password: z.string().min(1, "Informe a senha.") })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  if (!configured()) return { error: UNCONFIGURED };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    if (error.status === 429) return { error: TOO_MANY };
    if (error.code === "invalid_credentials") return { error: "E-mail ou senha incorretos." };
    if (error.code === "email_not_confirmed")
      return { error: "Confirme seu e-mail pelo link que enviamos antes de entrar." };
    return { error: "Não foi possível entrar. Tente de novo." };
  }
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const input = z
    .object({ name: z.string().trim().min(2, NAME).max(60, NAME), email, password })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  if (!configured()) return { error: UNCONFIGURED };

  const next = safeNext(form.get("next"), "/onboarding");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.data.email,
    password: input.data.password,
    options: { data: { full_name: input.data.name }, emailRedirectTo: await callbackUrl(next) },
  });
  const exists = { error: "Esse e-mail já tem conta.", exists: true };
  if (error) {
    if (error.status === 429) return { error: TOO_MANY };
    if (error.code === "user_already_exists") return exists;
    if (error.code === "weak_password") return { error: "Escolha uma senha mais forte." };
    return { error: "Não foi possível criar a conta. Tente de novo." };
  }
  // With e-mail confirmation on, Supabase answers an existing address with a user without identities.
  if (data.user && data.user.identities?.length === 0) return exists;
  if (data.session) redirect(next);
  return { sent: `Enviamos um link para ${input.data.email}. Abra o e-mail para confirmar a conta.` };
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"));
  const failed = `/entrar?erro=google&next=${encodeURIComponent(next)}`;
  if (!configured()) redirect(failed);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(next) },
  });
  redirect(error || !data.url ? failed : data.url);
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const input = email.safeParse(form.get("email"));
  if (!input.success) return { error: input.error.issues[0].message };
  if (!configured()) return { error: UNCONFIGURED };
  const supabase = await createClient();
  // The result is ignored on purpose: the answer never reveals who has an account (T-03).
  await supabase.auth.resetPasswordForEmail(input.data, { redirectTo: await callbackUrl("/recuperar-senha") });
  return { sent: "Se esse e-mail tiver conta, enviamos um link." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const input = password.safeParse(form.get("password"));
  if (!input.success) return { error: input.error.issues[0].message };
  if (input.data !== form.get("confirm")) return { error: "As senhas não são iguais." };
  if (!configured()) return { error: UNCONFIGURED };
  const supabase = await createClient();
  const store = await cookies();
  const userId = (await supabase.auth.getClaims()).data?.claims.sub;
  if (!userId || !verifyRecovery(store.get("recovery")?.value, userId)) return { error: "O link expirou. Peça um novo." };
  const { error } = await supabase.auth.updateUser({ password: input.data });
  if (error) {
    if (error.code === "same_password") return { error: "A nova senha precisa ser diferente da atual." };
    if (error.code === "weak_password") return { error: "Escolha uma senha mais forte." };
    return { error: "Não foi possível salvar a senha. Peça um novo link." };
  }
  store.delete("recovery");
  redirect("/inicio");
}

export async function switchAccount(form: FormData) {
  if (configured()) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect(safeNext(form.get("next"), "/entrar"));
}

export async function acceptInvite(_: FormState, form: FormData): Promise<FormState> {
  const token = inviteToken(String(form.get("token") ?? ""));
  if (!token) return { error: "Convite inválido" };
  if (!configured()) return { error: UNCONFIGURED };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/entrar?next=/convite/${token}`);
  const { data: workspaceId, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error) return { error: error.message };
  const joined = await supabase.from("workspaces").select("code").eq("id", workspaceId as string).single();
  redirect(joined.data ? wsPath(joined.data.code, "/inicio") : "/inicio");
}
