import type { Metadata } from "next";
import { ActionForm } from "@/components/shell/action-form";
import { getContext } from "@/lib/context";
import { changeEmail, changePassword, signOut } from "../actions";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function Page() {
  const { supabase, userId, email } = await getContext();
  const { data, error } = await supabase.from("profiles").select("full_name, avatar_url").eq("id", userId).single();
  if (error) throw new Error(error.message);

  return (
    <>
      <h1 className="page-title">Meu perfil</h1>
      <section className="card p-4">
        <ProfileForm name={data.full_name} avatarUrl={data.avatar_url} />
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-xl font-semibold">E-mail</h2>
        <ActionForm action={changeEmail} className="space-y-3">
          <div>
            <label className="label" htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" className="input" required defaultValue={email} />
          </div>
          <button className="btn-secondary">Alterar e-mail</button>
        </ActionForm>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-xl font-semibold">Senha</h2>
        <ActionForm action={changePassword} className="space-y-3">
          <div>
            <label className="label" htmlFor="atual">Senha atual</label>
            <input id="atual" name="current" type="password" className="input" required autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="senha">Nova senha</label>
            <input id="senha" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
          </div>
          <div>
            <label className="label" htmlFor="repetir">Repita a nova senha</label>
            <input id="repetir" name="repeat" type="password" className="input" required autoComplete="new-password" />
          </div>
          <button className="btn-secondary">Trocar senha</button>
        </ActionForm>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-xl font-semibold">Sessão</h2>
        <ActionForm action={signOut} className="flex flex-wrap gap-2">
          <button name="scope" value="local" className="btn-secondary">Sair</button>
          <button name="scope" value="global" className="btn-ghost text-danger">Sair de todos os dispositivos</button>
        </ActionForm>
      </section>
    </>
  );
}
