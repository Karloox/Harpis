import { CalendarClock, Diamond, PackageCheck, SquareCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

const THREAD = [
  { Icon: CalendarClock, title: "Reunião", text: "Planejamento da sprint, terça às 14h" },
  { Icon: Diamond, title: "Decisão", text: "Coleta offline vem antes do mapa" },
  { Icon: SquareCheck, title: "Tarefa", text: "Ajustar o formulário, com dono e prazo" },
  { Icon: PackageCheck, title: "Entrega", text: "Feita, e todo mundo sabe de onde veio" },
];

export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="on-night hidden flex-col justify-between gap-12 bg-night p-12 text-night-text lg:flex">
        <p className="flex items-center gap-3 font-title text-2xl font-semibold text-white">
          <Logo size={36} /> Harpis
        </p>
        <div>
          <p className="mb-10 max-w-md font-title text-4xl leading-tight font-semibold tracking-[-0.02em] text-balance text-white">
            Da reunião à entrega, sem perder o fio.
          </p>
          <div className="relative">
            <span aria-hidden className="thread-line absolute top-4 bottom-4 left-4 w-px bg-accent" />
            <ol className="space-y-6" aria-label="Exemplo de como uma decisão vira entrega">
              {THREAD.map(({ Icon, title, text }) => (
                <li key={title} className="relative flex items-start gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-accent bg-night text-accent">
                    <Icon size={16} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span>
                    <strong className="block font-semibold text-white">{title}</strong>
                    {text}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p>Para equipes pequenas que precisam saber o que foi combinado.</p>
      </aside>

      <div className="flex flex-col items-center justify-center gap-6 px-4 py-8">
        <p className="flex items-center gap-2 font-title text-2xl font-semibold text-primary lg:hidden">
          <Logo size={32} /> Harpis
        </p>
        <main className="card w-full max-w-[400px] p-6 sm:p-8">{children}</main>
        <footer>
          <Link href="/ajuda" className="text-muted underline underline-offset-4">
            Ajuda
          </Link>
        </footer>
      </div>
    </div>
  );
}
