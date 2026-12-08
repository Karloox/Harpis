import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signUp } from "../actions";
import { safeNext } from "../safe-next";
import { AuthForm, EmailField, GoogleButton, PasswordField } from "../ui";

export const metadata: Metadata = { title: "Criar conta" };

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default function Page({ searchParams }: Props) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Criar conta</h1>
      <Suspense fallback={<p>Carregando…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Props) {
  const next = safeNext((await searchParams).next, "/onboarding");
  const loginHref = next === "/onboarding" ? "/entrar" : `/entrar?next=${encodeURIComponent(next)}`;
  return (
    <>
      <GoogleButton next={next} />
      <AuthForm action={signUp} submit="Criar conta" loginHref={loginHref}>
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="name">
            Nome
          </label>
          <input id="name" name="name" className="input" autoComplete="name" required minLength={2} maxLength={60} />
        </div>
        <EmailField />
        <PasswordField strength />
      </AuthForm>
      <p className="mt-4 text-xs text-muted">
        Ao criar a conta você concorda com os{" "}
        <Link href="/termos" className="underline">
          Termos
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" className="underline">
          Política de Privacidade
        </Link>
        .
      </p>
      <p className="mt-4 text-center text-muted">
        Já tem conta?{" "}
        <Link href={loginHref} className="text-primary underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
