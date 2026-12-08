import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requestReset, updatePassword } from "../actions";
import { verifyRecovery } from "../recovery";
import { configured } from "../safe-next";
import { AuthForm, EmailField, PasswordField } from "../ui";

export const metadata: Metadata = { title: "Recuperar senha" };

type Props = { searchParams: Promise<{ erro?: string | string[] }> };

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<p>Carregando…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Props) {
  const { erro } = await searchParams;
  // Step 2 only for a session opened by the e-mail link (marked in /auth/callback).
  let signedIn = false;
  if (configured()) {
    const supabase = await createClient();
    const userId = (await supabase.auth.getClaims()).data?.claims.sub;
    signedIn = !!userId && verifyRecovery((await cookies()).get("recovery")?.value, userId);
  }

  if (signedIn)
    return (
      <>
        <h1 className="mb-4 text-xl font-semibold">Nova senha</h1>
        <AuthForm action={updatePassword} submit="Salvar senha">
          <PasswordField label="Nova senha" strength />
          <PasswordField label="Confirmar senha" name="confirm" />
        </AuthForm>
      </>
    );

  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Recuperar senha</h1>
      {erro === "link" && (
        <p className="error mb-3" role="alert">
          O link expirou ou não é válido. Peça um novo e abra neste mesmo navegador.
        </p>
      )}
      <AuthForm action={requestReset} submit="Enviar link">
        <EmailField />
      </AuthForm>
      <p className="mt-4 text-center">
        <Link href="/entrar" className="text-primary underline">
          Voltar para Entrar
        </Link>
      </p>
    </>
  );
}
