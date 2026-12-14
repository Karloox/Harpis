"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { signInWithGoogle, type FormState } from "./actions";

export function AuthForm({
  action,
  submit,
  loginHref = "/entrar",
  children,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  loginHref?: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  if (state.sent) return <p role="status">{state.sent}</p>;
  return (
    <form
      action={formAction}
      // Dispatching by hand keeps what was typed: React resets a form after its `action`.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="space-y-4"
    >
      {children}
      {state.error && (
        <p className="error" role="alert">
          {state.error}{" "}
          {state.exists && (
            <Link href={loginHref} className="font-semibold underline">
              Entrar?
            </Link>
          )}
        </p>
      )}
      <button className="btn-primary w-full" disabled={pending} aria-busy={pending}>
        {pending ? "Enviando…" : submit}
      </button>
    </form>
  );
}

export function EmailField() {
  return (
    <div>
      <label className="label" htmlFor="email">
        E-mail
      </label>
      <input id="email" name="email" type="email" className="input" autoComplete="email" required />
    </div>
  );
}

export function PasswordField({
  label = "Senha",
  name = "password",
  autoComplete = "new-password",
  strength = false,
}: {
  label?: string;
  name?: string;
  autoComplete?: "new-password" | "current-password";
  strength?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const isNew = autoComplete === "new-password";
  // ponytail: length and character variety only; use a dictionary check if weak passwords show up.
  const variety = [value.length >= 12, /[a-z]/.test(value) && /[A-Z]/.test(value), /\d/.test(value) && /[\W_]/.test(value)];
  const score = value.length < 8 ? Math.min(value.length, 1) : 1 + variety.filter(Boolean).length;
  const word = value.length < 8 ? "curta demais" : score <= 1 ? "fraca" : score === 2 ? "razoável" : "forte";

  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={name}
          name={name}
          type={shown ? "text" : "password"}
          className="input"
          autoComplete={autoComplete}
          required
          minLength={isNew ? 8 : undefined}
          maxLength={isNew ? 72 : undefined}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="button"
          className="btn-secondary px-2"
          onClick={() => setShown(!shown)}
          aria-label={shown ? "Ocultar senha" : "Mostrar senha"}
        >
          {shown ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
        </button>
      </div>
      {strength && (
        <>
          <meter
            className="mt-1 h-2 w-full"
            min={0}
            max={4}
            low={2}
            high={3}
            optimum={4}
            value={score}
            aria-label="Força da senha"
          />
          <p className="text-xs text-muted">{value ? `Força da senha: ${word}` : "Mínimo de 8 caracteres."}</p>
        </>
      )}
    </div>
  );
}

export function GoogleButton({ next }: { next: string }) {
  // Só aparece quando o provedor estiver ligado no Supabase.
  if (process.env.NEXT_PUBLIC_GOOGLE_AUTH !== "1") return null;
  return (
    <>
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <button className="btn-secondary w-full">
          <span aria-hidden className="font-bold">
            G
          </span>{" "}
          Continuar com Google
        </button>
      </form>
      <p className="my-4 flex items-center gap-3 text-xs text-subtle before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        ou
      </p>
    </>
  );
}
