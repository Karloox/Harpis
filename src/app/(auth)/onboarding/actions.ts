"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { today } from "@/lib/dates";
import { inviteHash, newInviteToken } from "@/lib/invite-token";
import { wsPath } from "@/lib/links";
import { createClient } from "@/lib/supabase/server";
import { configured } from "../safe-next";

const name = (what: string) => {
  const message = `${what} precisa ter de 2 a 60 caracteres.`;
  return z.string().trim().min(2, message).max(60, message);
};

const schema = z.object({
  workspace: name("O nome da empresa ou equipe"),
  role: z.enum(["Gestão", "Desenvolvimento", "Design", "Outro"]).nullable(),
  timezone: z.string().max(60),
  // null = "Pular": only the workspace is created.
  extra: z
    .object({
      project: name("O nome do projeto"),
      sample: z.boolean(),
      emails: z.array(z.email("Há um e-mail de convite inválido.")).max(20, "Convide no máximo 20 pessoas agora."),
    })
    .nullable(),
});

function validTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone });
    return timeZone;
  } catch {
    return "America/Sao_Paulo";
  }
}

export async function createOnboarding(input: z.input<typeof schema>): Promise<{
  error?: string;
  created?: boolean;
  links?: { email: string; token: string }[];
  home?: string;
}> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!configured()) return { error: "O serviço de contas ainda não está configurado." };
  const { workspace, role, extra } = parsed.data;
  const timezone = validTimeZone(parsed.data.timezone);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/entrar?next=/onboarding");
  const userId = auth.claims.sub;

  const member = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1);
  if (member.error) return { error: member.error.message };
  if (member.data.length) redirect("/inicio");

  const created = await supabase.rpc("create_workspace", { p_name: workspace, p_timezone: timezone });
  if (created.error) return { error: created.error.message };
  const workspaceId = created.data as string;
  const company = await supabase.from("workspaces").select("code").eq("id", workspaceId).single();
  const home = company.data ? wsPath(company.data.code, "/inicio") : "/inicio";

  // Metrics only (T-04); a failure here must not stop the onboarding.
  if (role) await supabase.from("profiles").update({ onboarding_role: role }).eq("id", userId);

  if (!extra) redirect(home);

  const failed = (message: string) => ({ error: `O workspace foi criado, mas houve um erro: ${message}`, created: true });

  const project = await supabase
    .from("projects")
    .insert({ workspace_id: workspaceId, name: extra.project, created_by: userId })
    .select("id")
    .single();
  if (project.error) return failed(project.error.message);

  if (extra.sample) {
    const meeting = await supabase
      .from("meetings")
      .insert({
        workspace_id: workspaceId,
        project_id: project.data.id,
        title: "Reunião de exemplo",
        starts_at: new Date().toISOString(),
        status: "in_progress",
        agenda: [
          { text: "Conhecer o Harpis", level: 0 },
          { text: "Combinar os próximos passos", level: 0 },
        ],
        created_by: userId,
      })
      .select("id")
      .single();
    if (meeting.error) return failed(meeting.error.message);
    const base = { workspace_id: workspaceId, meeting_id: meeting.data.id };
    const due_date = today(timezone);
    const steps = ["Clicar em Criar tarefa neste próximo passo", "Acompanhar a tarefa no quadro do projeto"];
    const results = await Promise.all([
      supabase.from("meeting_participants").insert({ meeting_id: meeting.data.id, user_id: userId }),
      supabase.from("decisions").insert({ ...base, text: "Vamos registrar as decisões das reuniões no Harpis." }),
      supabase
        .from("next_steps")
        .insert(steps.map((text, position) => ({ ...base, text, position, assignee_id: userId, due_date }))),
    ]);
    const error = results.find((r) => r.error)?.error;
    if (error) return failed(error.message);
  }

  // No e-mail service: the links are shown once, here, for the owner to send.
  const own = String(auth.claims.email ?? "").toLowerCase();
  const emails = [...new Set(extra.emails.map((e) => e.toLowerCase()))].filter((e) => e !== own);
  if (emails.length) {
    const links = emails.map((email) => ({ email, token: newInviteToken() }));
    const { error } = await supabase
      .from("invites")
      .insert(links.map(({ email, token }) => ({ workspace_id: workspaceId, email, invited_by: userId, token_hash: inviteHash(token) })));
    if (error) return failed(error.message);
    return { links, home: `${home}?tour=1` };
  }

  redirect(`${home}?tour=1`);
}
