import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signIn } from "../actions";
import { safeNext } from "../safe-next";
import { AuthForm, EmailField, GoogleButton, PasswordField } from "../ui";

export const metadata: Metadata = { title: "Entrar" };

type Props = { searchParams: Promise<{ next?: string | string[]; erro?: string | string[] }> };

const ERRORS: Record<string, string> = {
  google: "Não foi possível entrar com o Google. Tente de novo.",
  link: "Não foi possível validar o link. Se você já confirmou o e-mail, entre com sua senha.",
};

export default function Page({ searchParams }: Props) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Entrar</h1>
      <Suspense fallback={<p>Carregando…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Props) {
  const { next: raw, erro } = await searchParams;
  const next = safeNext(raw);
  const query = next === "/inicio" ? "" : `?next=${encodeURIComponent(next)}`;
  return (
    <>
      {typeof erro === "string" && Object.hasOwn(ERRORS, erro) && (
        <p className="error mb-3" role="alert">
          {ERRORS[erro]}
        </p>
      )}
      <GoogleButton next={next} />
      <AuthForm action={signIn} submit="Entrar">
        <input type="hidden" name="next" value={next} />
        <EmailField />
        <PasswordField autoComplete="current-password" />
        <p className="text-right">
          <Link href="/recuperar-senha" className="text-primary underline">
            Esqueci a senha
          </Link>
        </p>
      </AuthForm>
      <p className="mt-4 text-center text-muted">
        Não tem conta?{" "}
        <Link href={`/criar-conta${query}`} className="text-primary underline">
          Criar conta
        </Link>
      </p>
    </>
  );
}
