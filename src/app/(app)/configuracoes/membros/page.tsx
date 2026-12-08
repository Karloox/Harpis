import type { Metadata } from "next";
import { ActionForm } from "@/components/shell/action-form";
import { Avatar } from "@/components/shell/avatar";
import { getContext, getMembers } from "@/lib/context";
import { relativeDay, today } from "@/lib/dates";
import { changeInvite, changeMember } from "../actions";
import { CopyLink, InviteButton } from "./client";

export const metadata: Metadata = { title: "Membros" };

export default async function Page() {
  const { supabase, workspace, role, userId } = await getContext();
  const owner = role === "owner";
  const [members, emails, invites] = await Promise.all([
    getMembers(workspace.id),
    supabase.rpc("member_emails", { p_workspace: workspace.id }),
    // RLS returns nothing to non-owners.
    supabase.from("invites").select("id, email, token, created_at, expires_at")
      .eq("workspace_id", workspace.id).is("accepted_at", null).is("revoked_at", null).order("created_at"),
  ]);
  const failed = emails.error ?? invites.error;
  if (failed) throw new Error(failed.message);
  const emailOf = new Map((emails.data as { user_id: string; email: string }[]).map((e) => [e.user_id, e.email]));
  const now = new Date();
  const day = today(workspace.timezone, now);
  const relative = (iso: string) => relativeDay(today(workspace.timezone, new Date(iso)), day);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Membros ({members.length})</h1>
        {owner && <InviteButton />}
      </div>
      {!owner && <p className="rounded-lg bg-info-soft p-3">Só o Dono do workspace pode alterar isto.</p>}

      <ul className="card divide-y divide-border">
        {members.sort((a, b) => a.name.localeCompare(b.name, "pt-BR")).map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 p-3">
            <Avatar name={m.name} url={m.avatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate">{m.name}{m.id === userId && " (você)"}</p>
              <p className="truncate text-xs text-subtle">{emailOf.get(m.id)}</p>
            </div>
            <span className="badge bg-surface-alt">{m.role === "owner" ? "Dono" : "Membro"}</span>
            {owner && m.id !== userId && (
              <details>
                <summary className="btn-ghost list-none" aria-label={`Ações para ${m.name}`}>⋯</summary>
                <div className="mt-2 flex flex-wrap gap-2">
                  <ActionForm action={changeMember}>
                    <input type="hidden" name="user" value={m.id} />
                    <input type="hidden" name="do" value={m.role === "owner" ? "member" : "owner"} />
                    <button className="btn-secondary">{m.role === "owner" ? "Tornar Membro" : "Tornar Dono"}</button>
                  </ActionForm>
                  <ActionForm action={changeMember} confirm={`Remover ${m.name} do workspace? As tarefas de ${m.name} ficarão sem responsável.`}>
                    <input type="hidden" name="user" value={m.id} />
                    <input type="hidden" name="do" value="remove" />
                    <button className="btn-danger">Remover do workspace</button>
                  </ActionForm>
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>

      {owner && invites.data!.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Convites pendentes ({invites.data!.length})</h2>
          <p className="mb-2 text-muted">O Harpis ainda não envia e-mails: copie o link e mande para a pessoa.</p>
          <ul className="card divide-y divide-border">
            {invites.data!.map((i) => {
              const expired = Date.parse(i.expires_at) < now.getTime();
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-2 p-3">
                  <div className="min-w-0 flex-1 basis-52">
                    <p className="truncate">{i.email}</p>
                    <p className="text-xs text-subtle">
                      criado {relative(i.created_at)} · {expired ? <span className="text-danger">⚠ expirado</span> : `expira ${relative(i.expires_at)}`}
                    </p>
                  </div>
                  {!expired && <CopyLink key={i.token} token={i.token} />}
                  <ActionForm action={changeInvite} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={i.id} />
                    <button name="do" value="renew" className="btn-secondary">Gerar novo link</button>
                    <button name="do" value="cancel" className="btn-ghost text-danger">Cancelar</button>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
