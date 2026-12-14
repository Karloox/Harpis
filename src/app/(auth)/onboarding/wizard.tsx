"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { InviteLink } from "@/components/shell/action-form";
import { inviteToken } from "@/lib/links";
import { createOnboarding } from "./actions";

const ROLES = ["Gestão", "Desenvolvimento", "Design", "Outro"] as const;
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** First screen of a new account: open a company or join one with a personal invite. */
export function Start() {
  const [mode, setMode] = useState<"create" | "join">();
  if (mode === "create") return <Wizard onBack={() => setMode(undefined)} />;
  if (mode === "join") return <Join onBack={() => setMode(undefined)} />;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Como você quer começar?</h1>
      <button type="button" className="btn-primary w-full" onClick={() => setMode("create")}>
        Criar empresa
      </button>
      <button type="button" className="btn-secondary w-full" onClick={() => setMode("join")}>
        Entrar em uma empresa
      </button>
    </div>
  );
}

function Join({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const token = inviteToken(link);
        if (!token) return setError("Esse não parece um link de convite. Cole o link inteiro.");
        router.push(`/convite/${token}`);
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="link" className="mb-2 block text-xl font-semibold">
          Cole o link do convite
        </label>
        <input id="link" className="input" value={link} onChange={(e) => setLink(e.target.value)} required autoComplete="off" autoFocus />
        <p className="mt-2 text-xs text-muted">
          O convite é pessoal. Quem administra a empresa gera o link para o seu e-mail.
        </p>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-between gap-2">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Voltar
        </button>
        <button className="btn-primary">Continuar</button>
      </div>
    </form>
  );
}

function Wizard({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(1);
  const [workspace, setWorkspace] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number] | null>(null);
  const [project, setProject] = useState("");
  const [sample, setSample] = useState(true);
  const [email, setEmail] = useState("");
  const [emails, setEmails] = useState<string[]>([]);
  const [result, setResult] = useState<Awaited<ReturnType<typeof createOnboarding>>>();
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

  if (result?.links) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Envie os convites</h1>
        <p className="text-muted">
          O Harpis não envia e-mail. Copie cada link e mande para a pessoa: eles só aparecem agora.
        </p>
        {result.links.map((link) => <InviteLink key={link.token} {...link} />)}
        <Link href={result.home!} className="btn-primary w-full">Continuar</Link>
      </div>
    );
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
          <button type="button" className="btn-ghost w-full" onClick={onBack}>
            Voltar
          </button>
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
              O Harpis ainda não envia e-mails: no próximo passo você copia o link de cada convite.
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

      {result?.error && (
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
