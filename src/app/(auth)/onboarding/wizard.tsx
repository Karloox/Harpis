"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { createOnboarding } from "./actions";

const ROLES = ["Gestão", "Desenvolvimento", "Design", "Outro"] as const;
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function Wizard() {
  const [step, setStep] = useState(1);
  const [workspace, setWorkspace] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number] | null>(null);
  const [project, setProject] = useState("");
  const [sample, setSample] = useState(true);
  const [email, setEmail] = useState("");
  const [emails, setEmails] = useState<string[]>([]);
  const [result, setResult] = useState<{ error: string; created?: boolean }>();
  const [pending, start] = useTransition();

  /** Adds the typed address to the list; returns null when it is invalid. */
  function addEmail() {
    const value = email.trim();
    if (!value) return emails;
    if (!isEmail(value)) {
      setResult({ error: "Informe um e-mail válido." });
      return null;
    }
    const list = emails.includes(value) ? emails : [...emails, value];
    setEmails(list);
    setEmail("");
    setResult(undefined);
    return list;
  }

  function finish(extra: { project: string; sample: boolean; emails: string[] } | null) {
    setResult(undefined);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    start(async () => setResult(await createOnboarding({ workspace, role, timezone, extra })));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (step === 1) return setStep(2);
        const list = addEmail();
        if (list) finish({ project, sample, emails: list });
      }}
      className="space-y-4"
    >
      <p className="text-xs text-muted" aria-live="polite">
        Passo {step} de 2 <span aria-hidden>{step === 1 ? "●○" : "●●"}</span>
      </p>

      {step === 1 ? (
        <>
          <div>
            <label htmlFor="workspace" className="mb-2 block text-xl font-semibold">
              Como se chama sua empresa ou equipe?
            </label>
            <input
              key="workspace"
              id="workspace"
              className="input"
              value={workspace}
              onChange={(e) => setWorkspace(e.target.value)}
              required
              minLength={2}
              maxLength={60}
              autoComplete="organization"
              autoFocus
            />
          </div>
          <fieldset>
            <legend className="label">Seu papel</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {ROLES.map((r) => (
                <label key={r} className="flex items-center gap-1">
                  <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} /> {r}
                </label>
              ))}
            </div>
          </fieldset>
          <button className="btn-primary w-full">Continuar</button>
        </>
      ) : (
        <>
          <div>
            <label htmlFor="project" className="mb-2 block text-xl font-semibold">
              Qual é o primeiro projeto?
            </label>
            <input
              key="project"
              id="project"
              className="input"
              value={project}
              onChange={(e) => setProject(e.target.value)}
              required
              minLength={2}
              maxLength={60}
              autoFocus
            />
          </div>
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={sample} onChange={(e) => setSample(e.target.checked)} />
            Criar uma reunião de exemplo para eu ver como funciona
          </label>
          <div>
            <label htmlFor="invite" className="label">
              Convidar pessoas (opcional)
            </label>
            <div className="flex gap-2">
              <input
                id="invite"
                type="email"
                className="input"
                placeholder="email@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  addEmail();
                }}
              />
              <button type="button" className="btn-secondary px-2" onClick={addEmail} aria-label="Adicionar e-mail">
                <Plus size={16} aria-hidden />
              </button>
            </div>
            <ul className="mt-2 space-y-1">
              {emails.map((item) => (
                <li key={item} className="flex items-center justify-between gap-2">
                  <span className="break-all">{item}</span>
                  <button
                    type="button"
                    className="btn-ghost px-2"
                    onClick={() => setEmails(emails.filter((x) => x !== item))}
                    aria-label={`Remover ${item}`}
                  >
                    <X size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">
              O Harpis ainda não envia e-mails: copie o link de cada convite em Configurações, na aba Membros.
            </p>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="btn-ghost" onClick={() => setStep(1)} disabled={pending}>
              Voltar
            </button>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={() => finish(null)} disabled={pending}>
                Pular
              </button>
              <button className="btn-primary" disabled={pending} aria-busy={pending}>
                {pending ? "Criando…" : "Começar"}
              </button>
            </div>
          </div>
        </>
      )}

      {result && (
        <p className="error" role="alert">
          {result.error}{" "}
          {result.created && (
            <Link href="/inicio" className="font-semibold underline">
              Ir para o início
            </Link>
          )}
        </p>
      )}
    </form>
  );
}
