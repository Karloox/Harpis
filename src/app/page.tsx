import { CalendarClock, Diamond, SquareCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: { absolute: "Harpis: saiba de onde veio cada tarefa" },
  description: "Ata, decisões e tarefas ligadas entre si, para equipes pequenas saberem o que foi combinado.",
};

/* The trail read backwards: from a task to the conversation that created it. */
const TRAIL = [
  { Icon: SquareCheck, kind: "Tarefa", title: "Ajustar o formulário offline", detail: "Com a Ana, para sexta-feira" },
  { Icon: Diamond, kind: "Saiu desta decisão", title: "Coleta offline vem antes do mapa", detail: "Registrada pelo Bruno" },
  { Icon: CalendarClock, kind: "Tomada nesta reunião", title: "Planejamento da sprint", detail: "Terça, 14h, com 4 pessoas" },
];

const SCATTERED = [
  ["A chamada acabou", "e ninguém anotou quem ficou de fazer o quê."],
  ["As notas estão divididas", "entre dois ou três aplicativos, cada um do seu jeito."],
  ["Cada documento sai diferente", "como se viesse de uma empresa diferente."],
  ["O quadro ficou parado", "porque atualizar dá trabalho e não devolve nada."],
];

const STEPS = [
  {
    title: "Faça a reunião com a ata aberta",
    text: "Pauta, decisões e próximos passos ficam em três blocos fixos. Toda ata tem a mesma cara.",
    sample: ["Decisão", "Coleta offline vem antes do mapa"],
  },
  {
    title: "Transforme o combinado em tarefa",
    text: "Cada próximo passo vira tarefa com um clique, já com responsável e prazo. Dá para criar todas de uma vez.",
    sample: ["Próximo passo", "Ajustar o formulário, Ana, sexta"],
  },
  {
    title: "Acompanhe sem perguntar no grupo",
    text: "A tarefa aparece no quadro do projeto e no dia de quem vai fazer, com o link para a reunião de origem.",
    sample: ["A fazer", "Ajustar o formulário offline"],
  },
];

const ALSO = [
  ["Meu dia", "Cada pessoa abre e vê o que está atrasado, o que vence e as reuniões que vêm."],
  ["Documentos com a sua marca", "Modelos prontos, versões publicadas e PDF com o logo e a cor da empresa."],
  ["Uma área por empresa", "Cada empresa tem seu endereço, e os dados de uma não aparecem para outra."],
  ["Dono e Membro", "Só o Dono convida, arquiva e apaga de vez. O convite é pessoal e vale uma vez."],
];

const cta = "btn h-12 bg-accent px-6 text-base text-night hover:bg-[#e8a547]";

export default function Landing() {
  return (
    <div className="bg-surface text-base leading-7">
      <div className="on-night bg-night text-night-text">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <p className="flex items-center gap-2 font-title text-xl font-semibold text-white">
            <Logo size={32} /> Harpis
          </p>
          <nav aria-label="Acesso" className="flex items-center gap-1 text-sm sm:gap-3">
            <Link href="/entrar" className="btn text-white hover:bg-white/10">
              Entrar
            </Link>
            <Link href="/criar-conta" className="btn bg-white text-night hover:bg-primary-soft">
              Criar conta
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-20 lg:pb-28">
          <div>
            <h1 className="text-5xl leading-[1.05] font-semibold tracking-[-0.03em] text-white sm:text-6xl lg:text-7xl">
              De onde veio essa tarefa?
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8">
              No Harpis a resposta está na própria tarefa: a decisão que a criou, a reunião onde foi tomada, quem faz e
              até quando.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/criar-conta" className={cta}>
                Criar conta
              </Link>
              <a href="#como-funciona" className="text-white underline underline-offset-4">
                Ver como funciona
              </a>
            </div>
          </div>

          <div className="relative">
            <span aria-hidden className="thread-line absolute top-8 bottom-8 left-4 w-px bg-accent" />
            <ol className="space-y-4" aria-label="Exemplo: uma tarefa e a origem dela">
              {TRAIL.map(({ Icon, kind, title, detail }, i) => (
                <li key={title} className="relative flex items-center gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-accent bg-night text-accent">
                    <Icon size={16} strokeWidth={1.75} aria-hidden />
                  </span>
                  <div
                    className={
                      i === 0
                        ? "flex-1 rounded-xl bg-surface p-5 text-text shadow-float"
                        : "flex-1 rounded-xl border border-white/15 bg-white/5 p-4"
                    }
                  >
                    <p className={`text-sm ${i === 0 ? "text-subtle" : ""}`}>{kind}</p>
                    <p className={`font-semibold ${i === 0 ? "text-xl" : "text-white"}`}>{title}</p>
                    <p className={`text-sm ${i === 0 ? "text-muted" : ""}`}>{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div>
            <h2 className="text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl">
              O combinado se perde no caminho
            </h2>
            <p className="mt-4 max-w-md text-muted">
              A conversa fica num lugar, as notas em outro, as tarefas em um terceiro. Nenhum deles sabe da ligação.
            </p>
          </div>
          <ul className="divide-y divide-border border-y border-border">
            {SCATTERED.map(([start, end]) => (
              <li key={start} className="py-5 text-lg text-muted">
                <strong className="font-semibold text-text">{start}</strong> {end}
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className="bg-background py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <h2 className="text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl">
              Da reunião à tarefa, sem copiar e colar
            </h2>
            <ol className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-8">
              {STEPS.map(({ title, text, sample: [label, value] }, i) => (
                <li key={title} className="flex flex-col border-t-2 border-primary pt-5">
                  <p className="font-title text-2xl font-semibold text-primary">{i + 1}</p>
                  <h3 className="mt-2 text-xl font-semibold">{title}</h3>
                  <p className="mt-2 mb-6 text-muted">{text}</p>
                  <div className="card mt-auto p-4 text-sm leading-6">
                    <p className="text-subtle">{label}</p>
                    <p className="font-medium">{value}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <h2 className="text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl">E o resto do dia</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {ALSO.map(([term, text]) => (
              <div key={term}>
                <dt className="font-title text-xl font-semibold">{term}</dt>
                <dd className="mt-1 max-w-md text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="on-night bg-night py-20 text-center text-night-text">
          <div className="mx-auto max-w-2xl px-4">
            <h2 className="text-3xl leading-tight font-semibold tracking-[-0.02em] text-white sm:text-4xl">
              Feito para equipes de 3 a 15 pessoas
            </h2>
            <p className="mt-4 mb-8 text-lg">
              Times de produto, startups e projetos que precisam saber o que foi combinado.
            </p>
            <Link href="/criar-conta" className={cta}>
              Criar conta
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 py-8 text-sm text-muted sm:px-8">
        <p className="mr-auto">Harpis</p>
        <Link href="/ajuda" className="underline underline-offset-4">Ajuda</Link>
        <Link href="/termos" className="underline underline-offset-4">Termos</Link>
        <Link href="/privacidade" className="underline underline-offset-4">Privacidade</Link>
      </footer>
    </div>
  );
}
