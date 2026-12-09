"use client";

import Link from "@/components/ws-link";
import { useRouter } from "@/components/ws-link";
import { useState } from "react";

// Each balloon sits next to what it talks about.
const STEPS = [
  { title: "Aqui fica seu dia", text: "Reuniões de hoje, tarefas e pendências, tudo nesta tela.", place: "top-32 left-4 md:left-24 lg:left-72" },
  { title: "+ Novo cria qualquer coisa", text: "Tarefa, reunião, documento ou projeto. Atalho: tecla N.", place: "top-16 right-4" },
  { title: "Abra a reunião de exemplo", text: "Teste o botão Criar tarefa nos próximos passos.", place: "bottom-20 left-4 md:left-24 lg:left-72" },
];

/** T-04: three balloons shown once after onboarding (`/inicio?tour=1`). Not modal. */
export function Tour({ sampleHref }: { sampleHref: string | null }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const steps = sampleHref ? STEPS : STEPS.slice(0, 2);
  const step = steps[index];
  if (!step) return null;
  const last = index === steps.length - 1;
  const close = () => {
    setIndex(steps.length);
    router.replace("/inicio", { scroll: false });
  };

  return (
    <div role="dialog" aria-labelledby="tour-titulo" aria-describedby="tour-texto"
      onKeyDown={(e) => { if (e.key === "Escape") close(); }}
      className={`fixed z-40 w-72 max-w-[calc(100vw-32px)] rounded-lg border-2 border-accent bg-surface p-4 shadow-float ${step.place}`}>
      <p className="text-xs text-subtle">{index + 1} de {steps.length}</p>
      <h2 id="tour-titulo" className="font-semibold">{step.title}</h2>
      <p id="tour-texto" className="text-muted">{step.text}</p>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={close}>{last ? "Concluir" : "Pular"}</button>
        {!last && <button key={index} type="button" autoFocus className="btn-primary" onClick={() => setIndex(index + 1)}>Próximo</button>}
        {last && sampleHref && <Link href={sampleHref} className="btn-primary" onClick={() => setIndex(steps.length)}>Abrir reunião</Link>}
      </div>
    </div>
  );
}
