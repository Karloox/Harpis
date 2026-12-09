/* Static samples of the product screens for the presentation page. Decorative: each one reads as an image. */
import { Check, Diamond, Link2 } from "lucide-react";

function Frame({ label, title, children }: { label: string; title: string; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={label} className="overflow-hidden rounded-2xl border border-border bg-surface text-sm leading-6 text-text shadow-float">
      <p className="border-b border-border bg-surface-alt px-4 py-2.5 font-semibold">{title}</p>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function MinutesMock() {
  return (
    <Frame label="Exemplo de ata com pauta, decisões e próximos passos" title="Ata: Planejamento da sprint">
      <p className="font-semibold">Pauta</p>
      <p className="text-muted">Coleta em campo e mapa de visitas</p>
      <p className="mt-4 font-semibold">Decisões</p>
      <p className="mt-1 flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2">
        <Diamond size={14} className="shrink-0 text-warning" aria-hidden /> Coleta offline vem antes do mapa
      </p>
      <p className="mt-4 font-semibold">Próximos passos</p>
      <p className="mt-1 rounded-lg border border-border px-3 py-2">Ajustar o formulário offline</p>
    </Frame>
  );
}

const NEXT = [
  { text: "Ajustar o formulário offline", who: "Ana, sexta", done: true },
  { text: "Testar sem internet", who: "Bruno, segunda", done: false },
  { text: "Avisar a equipe de campo", who: "Carla, hoje", done: false },
];

export function NextStepsMock() {
  return (
    <Frame label="Exemplo de próximos passos virando tarefas" title="Próximos passos">
      <ul className="space-y-2">
        {NEXT.map(({ text, who, done }) => (
          <li key={text} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
            <span>
              <span className="block font-medium">{text}</span>
              <span className="text-subtle">{who}</span>
            </span>
            {done ? (
              <span className="badge bg-success-soft text-success">
                <Check size={12} aria-hidden /> Virou tarefa
              </span>
            ) : (
              <span className="rounded-lg border border-border px-2.5 py-1 font-semibold">Criar tarefa</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-lg bg-primary py-2 text-center font-semibold text-white">Criar todas</p>
    </Frame>
  );
}

const COLUMNS = [
  { name: "A fazer", cards: ["Testar sem internet", "Avisar a equipe"] },
  { name: "Fazendo", cards: ["Ajustar o formulário"] },
  { name: "Feito", cards: ["Escolher a biblioteca"] },
];

export function BoardMock() {
  return (
    <Frame label="Exemplo de quadro com as colunas A fazer, Fazendo e Feito" title="Quadro do projeto">
      <div className="grid grid-cols-3 gap-2">
        {COLUMNS.map(({ name, cards }) => (
          <div key={name} className="rounded-lg bg-surface-alt p-2">
            <p className="mb-2 font-semibold">{name}</p>
            {cards.map((card) => (
              <div key={card} className="mb-2 rounded-md border border-border bg-surface p-2 text-xs leading-5 shadow-card">
                {card}
                {card.startsWith("Ajustar") && (
                  <span className="mt-1 flex items-center gap-1 text-primary">
                    <Link2 size={12} aria-hidden /> Da reunião
                  </span>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function MyDayMock() {
  return (
    <Frame label="Exemplo da tela Meu dia" title="Meu dia">
      <ul className="space-y-2">
        <li className="flex items-center justify-between gap-3">
          Revisar o relatório <span className="badge bg-danger-soft text-danger">Atrasada</span>
        </li>
        <li className="flex items-center justify-between gap-3">
          Avisar a equipe de campo <span className="badge bg-warning-soft text-warning">Hoje</span>
        </li>
        <li className="flex items-center justify-between gap-3">
          Planejamento da sprint <span className="badge bg-info-soft text-info">14h</span>
        </li>
      </ul>
    </Frame>
  );
}

export function DocumentMock() {
  return (
    <div role="img" aria-label="Exemplo de documento com a marca da empresa" className="rounded-lg border border-border bg-surface p-4 text-xs leading-5 text-text shadow-float">
      <p className="flex items-center gap-2 border-b-4 border-success pb-2 font-title text-sm font-semibold">
        <span className="size-6 rounded-md bg-success" /> Sua empresa
      </p>
      <p className="mt-3 text-sm font-semibold">Relatório de entrega</p>
      <p className="text-subtle">Versão 1.0</p>
      <span className="mt-3 block h-2 w-full rounded bg-surface-alt" />
      <span className="mt-2 block h-2 w-4/5 rounded bg-surface-alt" />
      <span className="mt-2 block h-2 w-11/12 rounded bg-surface-alt" />
    </div>
  );
}
