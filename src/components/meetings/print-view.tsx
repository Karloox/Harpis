import type { AgendaItem, Decision, Member, Step } from "./lib";

/** Printed version of the minutes (RN-021), through the browser's "Save as PDF". */
export function PrintView({ workspace, project, title, when, author, participants, agenda, decisions, steps, members, printedOn }: {
  workspace: { name: string; logo_url: string | null; brand_color: string };
  project: string;
  title: string;
  when: string;
  author: string;
  participants: Member[];
  agenda: AgendaItem[];
  decisions: Decision[];
  steps: Step[];
  members: Member[];
  printedOn: string;
}) {
  const color = { color: workspace.brand_color };
  const css = `@media print {
    body *:not(:has(.ata-print)):not(.ata-print):not(.ata-print *) { display: none !important; }
    @page { margin: 18mm; @bottom-center { content: "Página " counter(page) " de " counter(pages) " · Gerado pelo Harpis em ${printedOn}"; font-size: 9pt; } }
  }`;
  return (
    <div className="ata-print hidden space-y-4 bg-surface print:block">
      <style>{css}</style>
      <header className="flex items-center gap-3 border-b border-border pb-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- user logo from any host, print only */}
        {workspace.logo_url && <img src={workspace.logo_url} alt="" className="h-10" />}
        <strong>{workspace.name}</strong>
      </header>
      <h1 className="page-title" style={color}>{title}</h1>
      <p>
        {project} · {when} · Autor: {author}
        <br />
        Participantes: {participants.map((p) => p.name).join(", ") || "nenhum"}
      </p>
      <h2 className="text-xl font-semibold" style={color}>Pauta</h2>
      <ul className="list-disc pl-5">
        {agenda.filter((t) => t.text.trim()).map((t, i) => <li key={i} className={t.level ? "ml-6" : ""}>{t.text}</li>)}
      </ul>
      <h2 className="text-xl font-semibold" style={color}>Decisões</h2>
      <ol className="list-decimal pl-5">
        {decisions.map((d) => <li key={d.id}>{d.text}</li>)}
      </ol>
      <h2 className="text-xl font-semibold" style={color}>Próximos passos</h2>
      <ul className="list-disc pl-5">
        {steps.map((s) => (
          <li key={s.id}>
            {s.text} — {members.find((m) => m.id === s.assignee_id)?.name ?? "sem responsável"} —{" "}
            {s.due_date ? s.due_date.split("-").reverse().join("/") : "sem prazo"}
          </li>
        ))}
      </ul>
    </div>
  );
}
