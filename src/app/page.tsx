import { CalendarClock, ChevronDown, Diamond, FileText, KanbanSquare, NotebookPen, PhoneCall, SquareCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BoardMock, DocumentMock, MinutesMock, MyDayMock, NextStepsMock } from "@/components/landing-mocks";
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
  { Icon: PhoneCall, start: "A chamada acabou", end: "e ninguém anotou quem ficou de fazer o quê." },
  { Icon: NotebookPen, start: "As notas estão divididas", end: "entre dois ou três aplicativos, cada um do seu jeito." },
  { Icon: FileText, start: "Cada documento sai diferente", end: "como se viesse de uma empresa diferente." },
  { Icon: KanbanSquare, start: "O quadro ficou parado", end: "porque atualizar dá trabalho e não devolve nada." },
];

const STEPS = [
  {
    title: "Faça a reunião com a ata aberta",
    text: "Pauta, decisões e próximos passos ficam em três blocos fixos. Toda ata tem a mesma cara, e quem faltou entende em um minuto.",
    Mock: MinutesMock,
  },
  {
    title: "Transforme o combinado em tarefa",
    text: "Cada próximo passo vira tarefa com um clique, já com responsável e prazo. No fim da reunião, dá para criar todas de uma vez.",
    Mock: NextStepsMock,
  },
  {
    title: "Acompanhe sem perguntar no grupo",
    text: "A tarefa aparece no quadro do projeto e no dia de quem vai fazer, com o caminho de volta para a reunião de origem.",
    Mock: BoardMock,
  },
];

const FAQ = [
  ["Preciso instalar alguma coisa?", "Não. O Harpis funciona no navegador."],
  ["Como minha equipe entra?", "O Dono convida cada pessoa pelo e-mail e envia o link. O convite é pessoal, vale uma vez e expira em 7 dias."],
  ["Outra empresa consegue ver os meus dados?", "Não. Cada empresa tem a sua área, e o banco de dados só mostra o conteúdo para quem é membro dela."],
  ["Posso participar de mais de uma empresa?", "Sim. Você usa a mesma conta e troca de empresa pelo menu."],
  ["Apaguei algo sem querer. E agora?", "Projetos, reuniões, tarefas e documentos excluídos ficam na lixeira por 30 dias. Quem excluiu ou o Dono pode restaurar."],
];

const h2 = "text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl";
const wrap = "mx-auto max-w-6xl px-4 sm:px-8";
const cta = "btn h-12 bg-accent px-6 text-base text-night hover:bg-[#e8a547]";

export default function Landing() {
  return (
    <div className="bg-surface text-base leading-7">
      <header className="on-night sticky top-0 z-10 border-b border-white/10 bg-night text-night-text">
        <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
          <a href="#inicio" className="flex items-center gap-2 font-title text-xl font-semibold text-white">
            <Logo size={32} /> Harpis
          </a>
          <nav aria-label="Seções" className="hidden gap-6 text-sm md:flex">
            <a href="#como-funciona" className="hover:text-white">Como funciona</a>
            <a href="#recursos" className="hover:text-white">Recursos</a>
            <a href="#perguntas" className="hover:text-white">Perguntas</a>
          </nav>
          <nav aria-label="Acesso" className="flex items-center gap-1 text-sm sm:gap-3">
            <Link href="/entrar" className="btn text-white hover:bg-white/10">
              Entrar
            </Link>
            <Link href="/criar-conta" className="btn bg-white text-night hover:bg-primary-soft">
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <div id="inicio" className="on-night bg-night text-night-text">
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
        <section className={`${wrap} py-24`}>
          <h2 className={h2}>O combinado se perde no caminho</h2>
          <p className="mt-4 max-w-xl text-lg text-muted">
            A conversa fica num lugar, as notas em outro, as tarefas em um terceiro. Nenhum deles sabe da ligação.
          </p>
          <ul className="mt-12 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {SCATTERED.map(({ Icon, start, end }) => (
              <li key={start} className="flex items-start gap-4 border-t border-border pt-6 text-lg text-muted">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <p>
                  <strong className="font-semibold text-text">{start}</strong> {end}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className="scroll-mt-16 bg-background py-24">
          <div className={wrap}>
            <h2 className={h2}>Da reunião à tarefa, sem copiar e colar</h2>
            <ol className="mt-16 space-y-20">
              {STEPS.map(({ title, text, Mock }, i) => (
                <li key={title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
                  <div className={i % 2 ? "lg:order-2" : ""}>
                    <p className="flex size-10 items-center justify-center rounded-full bg-primary font-title text-lg font-semibold text-white">
                      {i + 1}
                    </p>
                    <h3 className="mt-5 text-2xl leading-snug font-semibold">{title}</h3>
                    <p className="mt-3 max-w-md text-muted">{text}</p>
                  </div>
                  <Mock />
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="recursos" className={`${wrap} scroll-mt-16 py-24`}>
          <h2 className={h2}>E o resto do dia também</h2>
          <div className="mt-12 grid gap-6 lg:grid-cols-5">
            <div className="grid content-between gap-8 rounded-3xl bg-primary-soft p-6 sm:p-8 lg:col-span-3">
              <div>
                <h3 className="text-2xl font-semibold">Meu dia</h3>
                <p className="mt-2 max-w-md text-muted">
                  Cada pessoa abre e vê o que está atrasado, o que vence hoje e as reuniões que vêm.
                </p>
              </div>
              <MyDayMock />
            </div>
            <div className="grid content-between gap-8 rounded-3xl bg-surface-alt p-6 sm:p-8 lg:col-span-2">
              <div>
                <h3 className="text-2xl font-semibold">Documentos com a sua marca</h3>
                <p className="mt-2 text-muted">Modelos prontos, versões publicadas e PDF com o seu logo e a sua cor.</p>
              </div>
              <DocumentMock />
            </div>
            <div className="rounded-3xl border border-primary/30 bg-primary-soft p-6 sm:p-8 lg:col-span-5">
              <h3 className="text-2xl font-semibold">A ata para o seu cliente, por link</h3>
              <p className="mt-2 max-w-2xl text-muted">
                Terminou a reunião, gere um link e envie. O cliente lê pauta, decisões e próximos passos sem criar conta,
                e você pode revogar o link quando quiser.
              </p>
            </div>
            <div className="rounded-3xl border border-border p-6 sm:p-8 lg:col-span-2">
              <h3 className="text-2xl font-semibold">Uma área por empresa</h3>
              <p className="mt-2 text-muted">Cada empresa tem seu endereço, e os dados de uma não aparecem para outra.</p>
            </div>
            <div className="rounded-3xl border border-border p-6 sm:p-8 lg:col-span-3">
              <h3 className="text-2xl font-semibold">Dono e Membro</h3>
              <p className="mt-2 text-muted">
                Todos criam e editam o trabalho. Só o Dono convida pessoas, arquiva projetos e apaga de vez.
              </p>
            </div>
          </div>
        </section>

        <section id="perguntas" className="scroll-mt-16 bg-background py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-8">
            <h2 className={h2}>Perguntas frequentes</h2>
            <div className="mt-10 divide-y divide-border border-y border-border">
              {FAQ.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown size={20} aria-hidden className="shrink-0 text-subtle transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pb-5 text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="on-night bg-night py-24 text-center text-night-text">
          <div className="mx-auto max-w-2xl px-4">
            <h2 className={`${h2} text-white`}>A próxima reunião pode terminar com tudo anotado</h2>
            <p className="mt-4 mb-8 text-lg">Feito para equipes de 3 a 15 pessoas: agências, consultorias e times de projeto.</p>
            <Link href="/criar-conta" className={cta}>
              Criar conta
            </Link>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center gap-x-6 gap-y-3 py-10 text-sm text-muted`}>
        <p className="mr-auto flex items-center gap-2">
          <Logo size={24} /> Harpis: da reunião à entrega, sem perder o fio.
        </p>
        <Link href="/termos" className="underline underline-offset-4">Termos</Link>
        <Link href="/privacidade" className="underline underline-offset-4">Privacidade</Link>
      </footer>
    </div>
  );
}
