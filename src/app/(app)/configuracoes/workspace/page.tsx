import type { Metadata } from "next";
import { ActionForm } from "@/components/shell/action-form";
import { getContext } from "@/lib/context";
import { deleteWorkspace, savePreferences } from "../actions";
import { IdentityForm } from "./identity-form";

export const metadata: Metadata = { title: "Workspace" };

export default async function Page() {
  const { workspace, role } = await getContext();
  const owner = role === "owner";
  const zones = [...new Set([workspace.timezone, ...Intl.supportedValuesOf("timeZone")])];

  return (
    <>
      <h1 className="page-title">Workspace</h1>
      {!owner && <p className="rounded-lg bg-info-soft p-3">Só o Dono do workspace pode alterar isto.</p>}

      <section className="card space-y-4 p-4">
        <h2 className="text-xl font-semibold">Identidade</h2>
        <IdentityForm name={workspace.name} color={workspace.brand_color} logo={workspace.logo_url} owner={owner} />
      </section>

      <section className="card space-y-4 p-4">
        <h2 className="text-xl font-semibold">Preferências</h2>
        <ActionForm action={savePreferences} className="space-y-3">
          <div>
            <label className="label" htmlFor="fuso">Fuso horário</label>
            <select key={workspace.timezone} id="fuso" name="timezone" className="input" defaultValue={workspace.timezone} disabled={!owner}>
              {zones.map((z) => <option key={z}>{z}</option>)}
            </select>
          </div>
          <p className="text-muted">Formato de data: DD/MM/AAAA</p>
          {owner && <button className="btn-secondary">Salvar preferências</button>}
        </ActionForm>
      </section>

      {owner && (
        <section className="card space-y-3 !border-danger p-4">
          <h2 className="text-xl font-semibold text-danger">Zona de perigo</h2>
          <p>Excluir o workspace apaga de vez projetos, reuniões, tarefas e documentos. Não dá para desfazer.</p>
          <ActionForm action={deleteWorkspace} className="space-y-3">
            <div>
              <label className="label" htmlFor="confirma">Para confirmar, digite <strong>{workspace.name}</strong></label>
              <input id="confirma" name="confirm" className="input" required autoComplete="off" />
            </div>
            <button className="btn-danger">Excluir workspace</button>
          </ActionForm>
        </section>
      )}
    </>
  );
}
