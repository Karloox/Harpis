import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { inviteToken } from "@/lib/links";
import { createClient } from "@/lib/supabase/server";
import { acceptInvite, switchAccount } from "../../actions";
import { configured } from "../../safe-next";
import { AuthForm } from "../../ui";

export const metadata: Metadata = { title: "Convite" };

type Props = { params: Promise<{ token: string }> };

type Invite = {
  workspace_name: string;
  workspace_logo_url: string | null;
  inviter_name: string | null;
  email: string;
  status: "valid" | "expired" | "used" | "revoked";
};

export default function Page({ params }: Props) {
  return (
    <div className="space-y-4 text-center">
      <Suspense fallback={<p>Carregando convite…</p>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: Props) {
  const { token } = await params;
  if (!configured()) return <p role="alert">O serviço de contas ainda não está configurado.</p>;

  const invalid = (
    <>
      <p role="alert">Este convite não é válido. Peça um novo a quem convidou você.</p>
      <Link href="/entrar" className="btn-secondary w-full">
        Entrar
      </Link>
    </>
  );
  if (inviteToken(token) !== token) return invalid;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invite", { p_token: token });
  if (error) return <p role="alert">{error.message}</p>;
  const invite = (data as Invite[])[0];
  if (!invite) return invalid;

  const inviter = invite.inviter_name ?? "quem convidou você";
  if (invite.status === "expired") return <p role="alert">Este convite expirou. Peça um novo a {inviter}.</p>;
  if (invite.status === "revoked") return <p role="alert">Este convite foi cancelado. Peça um novo a {inviter}.</p>;
  if (invite.status === "used")
    return (
      <>
        <p role="alert">Este convite já foi usado.</p>
        {/* A signed-in visitor is sent from /entrar to /inicio by the proxy. */}
        <Link href="/entrar" className="btn-primary w-full">
          Entrar
        </Link>
      </>
    );

  const email = (await supabase.auth.getClaims()).data?.claims.email as string | undefined;
  const path = `/convite/${token}`;
  const next = `?next=${encodeURIComponent(path)}`;

  return (
    <>
      {invite.workspace_logo_url && (
        // eslint-disable-next-line @next/next/no-img-element -- remote logo from any host
        <img src={invite.workspace_logo_url} alt="" className="mx-auto size-16 rounded-lg object-contain" />
      )}
      <h1 className="text-xl font-semibold">
        {invite.inviter_name ?? "Alguém"} convidou você para o workspace {invite.workspace_name}
      </h1>

      {!email ? (
        <>
          <p className="break-words text-muted">O convite é para {invite.email}.</p>
          <Link href={`/entrar${next}`} className="btn-primary w-full">
            Entrar e aceitar
          </Link>
          <p className="text-subtle">ou</p>
          <Link href={`/criar-conta${next}`} className="btn-secondary w-full">
            Criar conta e aceitar
          </Link>
        </>
      ) : email.toLowerCase() === invite.email.toLowerCase() ? (
        <AuthForm action={acceptInvite} submit="Aceitar convite">
          <input type="hidden" name="token" value={token} />
        </AuthForm>
      ) : (
        <>
          <p className="break-words" role="alert">
            Você está como {email}, mas o convite é para {invite.email}.
          </p>
          <form action={switchAccount}>
            <input type="hidden" name="next" value={path} />
            <button className="btn-primary w-full">Trocar de conta</button>
          </form>
        </>
      )}
    </>
  );
}
