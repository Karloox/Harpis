import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { ddmm } from "@/lib/tasks";
import { inviteHash } from "@/lib/invite-token";
import { createClient } from "@/lib/supabase/server";

// Link de leitura da ata (migração 007): o visitante não tem conta e não deve ser indexado.
export const metadata: Metadata = {
  title: "Ata da reunião",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Minutes = {
  title: string;
  starts_at: string;
  duration_min: number;
  expires_at: string;
  timezone: string;
  workspace_name: string;
  project_name: string;
  participants: string[];
  agenda: { text: string; level: number }[];
  decisions: string[];
  steps: { text: string; assignee: string | null; due_date: string | null }[];
};

type Props = { params: Promise<{ codigo: string }> };

export default function Page({ params }: Props) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
      <Suspense fallback={<p className="text-muted">Carregando a ata…</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children?: React.ReactNode[] }) {
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children?.length ? <ul className="space-y-1.5">{children}</ul> : <p className="text-muted">{empty}</p>}
    </section>
  );
}

async function Content({ params }: Props) {
  const { codigo } = await params;
  // 43 characters (base64url of 32 bytes); anything else is not worth a database call.
  const invalid = !/^[A-Za-z0-9_-]{36,64}$/.test(codigo);
  const minutes = invalid ? null : await load(codigo);
  if (!minutes) {
    return (
      <div role="alert" className="card p-6 text-center">
        <p className="font-semibold">Este link não está disponível.</p>
        <p className="mt-1 text-muted">Ele pode ter expirado ou sido cancelado. Peça um novo a quem enviou.</p>
      </div>
    );
  }
  const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "full", timeStyle: "short", timeZone: minutes.timezone })
    .format(new Date(minutes.starts_at));
  return (
    <article>
      <header className="flex items-center gap-2 border-b border-border pb-4">
        <Logo size={28} />
        <span className="font-title text-lg font-semibold">Harpis</span>
        <span className="ml-auto text-muted">{minutes.workspace_name}</span>
      </header>
      <p className="mt-6 text-muted">{minutes.project_name}</p>
      <h1 className="page-title">{minutes.title}</h1>
      <p className="mt-1 text-muted">{when} · {minutes.duration_min} min</p>
      <p className="mt-1">
        <strong>Participantes:</strong> {minutes.participants.length ? minutes.participants.join(", ") : "Nenhum registrado"}
      </p>
      <Section title="Pauta" empty="Nenhum tópico.">
        {minutes.agenda.filter((a) => a.text.trim()).map((a, i) => (
          <li key={i} className={a.level ? "ml-6" : ""}>• {a.text}</li>
        ))}
      </Section>
      <Section title="Decisões" empty="Nenhuma decisão registrada.">
        {minutes.decisions.map((d, i) => <li key={i}>◇ {d}</li>)}
      </Section>
      <Section title="Próximos passos" empty="Nenhum próximo passo.">
        {minutes.steps.map((s, i) => (
          <li key={i}>
            {s.text}
            <span className="text-muted"> · {s.assignee ?? "sem responsável"} · {s.due_date ? `até ${ddmm(s.due_date)}` : "sem prazo"}</span>
          </li>
        ))}
      </Section>
      <p className="mt-8 border-t border-border pt-3 text-xs text-subtle print:hidden">
        Link válido até {new Date(minutes.expires_at).toLocaleDateString("pt-BR", { timeZone: minutes.timezone })}.
        Para salvar em PDF, use Ctrl+P.
      </p>
    </article>
  );
}

async function load(codigo: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("shared_minutes", { p_hash: inviteHash(codigo) });
  return (data as Minutes | null) ?? null;
}
