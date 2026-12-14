"use client";

import { Check, Diamond, FileDown, ListPlus, Plus, Trash2, TriangleAlert } from "lucide-react";
import Link from "@/components/ws-link";
import { useRouter } from "@/components/ws-link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { changeStatus, createTasks, deleteMeeting, removeItem, setParticipant } from "@/app/(app)/e/[codigo]/reunioes/actions";
import { Modal } from "@/components/modal";
import { toast as notify } from "@/components/tasks/toast";
import { createClient } from "@/lib/supabase/client";
import { createAutosave } from "./autosave";
import { Avatars, StatusBadge } from "./bits";
import {
  addDays, initials, mergeRows, missing, MISSING_MESSAGE, nextMonday, opKey,
  type AgendaItem, type Decision, type Member, type Op, type Status, type Step,
} from "./lib";
import { PrintView } from "./print-view";
import { Reschedule } from "./reschedule";
import { ShareDialog } from "./share-dialog";

type Meeting = { title: string; status: Status; agenda: AgendaItem[] };

const MEETING_COLUMNS = "title, status, agenda";
const DECISION_COLUMNS = "id, text, position, created_by, created_at";
const STEP_COLUMNS = "id, text, assignee_id, due_date, decision_id, position, task_id";
const OFFLINE = "Não foi possível falar com o servidor. Tente de novo.";

const upsert = <T extends { id: string }>(rows: T[], row: T) =>
  rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row];
const nextPosition = (rows: { position: number }[]) => Math.max(-1, ...rows.map((r) => r.position)) + 1;
const focusLater = (elementId: string) => requestAnimationFrame(() => document.getElementById(elementId)?.focus());

export function Minutes(props: {
  meetingId: string;
  userId: string;
  workspace: { name: string; logo_url: string | null; brand_color: string; timezone: string };
  project: { id: string; name: string };
  archived: boolean;
  canReopen: boolean;
  /** Bloco da reunião anterior, montado no servidor. */
  previous?: React.ReactNode;
  startsLocal: string;
  duration: number;
  askToStart: boolean;
  today: string;
  when: string;
  author: string;
  members: Member[];
  meeting: Meeting;
  participants: string[];
  decisions: Decision[];
  steps: Step[];
}) {
  const { meetingId, userId, workspace, project, archived, today, members } = props;
  const router = useRouter();
  const [store] = useState(() =>
    createAutosave(meetingId, `harpis:ata:${userId}:${meetingId}`, [...props.decisions, ...props.steps].map((r) => r.id)),
  );
  const save = useSyncExternalStore(store.subscribe, store.snapshot, store.serverSnapshot);

  const [meeting, setMeeting] = useState(props.meeting);
  const [decisions, setDecisions] = useState(props.decisions);
  const [steps, setSteps] = useState(props.steps);
  const [participants, setParticipants] = useState(props.participants);
  const [others, setOthers] = useState<Record<string, string>>({}); // item key -> who is editing it
  const [modal, setModal] = useState<"start" | "conclude" | null>(props.askToStart ? "start" : null);
  const [error, setError] = useState("");
  const [hint, setHint] = useState<{ id: string; text: string } | null>(null);
  const [toast, setToast] = useState("");
  const shareButton = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);

  const done = meeting.status === "done";
  const agendaLocked = done || archived; // RN-009, RN-006
  const myName = members.find((m) => m.id === userId)?.name ?? "Alguém";
  const nameOf = (id: string | null) => members.find((m) => m.id === id)?.name;
  const time = (value: string | Date) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: workspace.timezone, hour: "2-digit", minute: "2-digit" }).format(new Date(value));

  // ---- editing --------------------------------------------------------------

  /** Shows a change on screen. */
  function apply(op: Op) {
    if (op.kind === "title") setMeeting((m) => ({ ...m, title: op.value }));
    else if (op.kind === "agenda") setMeeting((m) => ({ ...m, agenda: op.value }));
    else if (op.kind === "decision") {
      setDecisions((all) => {
        const old = all.find((d) => d.id === op.row.id);
        return upsert(all, { created_by: userId, created_at: new Date().toISOString(), ...old, ...op.row });
      });
    } else {
      setSteps((all) => upsert(all, { task_id: null, ...all.find((s) => s.id === op.row.id), ...op.row }));
    }
  }

  /** Shows a change and saves it. A new item that is still blank is not worth saving. */
  function edit(op: Op) {
    apply(op);
    const blank =
      "row" in op && !store.isSaved(op.row.id) && !op.row.text.trim() &&
      (op.kind === "decision" || (!op.row.assignee_id && !op.row.due_date));
    if (blank) store.drop(opKey(op));
    else store.queue(op);
  }

  const editStep = (step: Step, change: Partial<Step>) => {
    setHint(null);
    const { id, text, assignee_id, due_date, decision_id, position } = { ...step, ...change };
    edit({ kind: "step", row: { id, text, assignee_id, due_date, decision_id, position } });
  };

  function addDecision() {
    const id = crypto.randomUUID();
    apply({ kind: "decision", row: { id, text: "", position: nextPosition(decisions) } });
    focusLater(`decision-${id}`);
  }

  function addStep(decisionId: string | null = null) {
    const id = crypto.randomUUID();
    apply({
      kind: "step",
      row: { id, text: "", assignee_id: null, due_date: null, decision_id: decisionId, position: nextPosition(steps) },
    });
    focusLater(`step-${id}-text`);
  }

  /** Leaving a new item without writing anything removes it. */
  function leave(kind: "decision" | "step", id: string, blank: boolean) {
    store.focus(null);
    if (!blank || store.isSaved(id) || store.has(`${kind}:${id}`)) return;
    if (kind === "decision") setDecisions((all) => all.filter((d) => d.id !== id));
    else setSteps((all) => all.filter((s) => s.id !== id));
  }

  // ---- server actions -------------------------------------------------------

  async function act(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch {
      setError(OFFLINE);
    } finally {
      setBusy(false);
    }
  }

  const remove = (kind: "decision" | "step", id: string, text: string) =>
    act(async () => {
      if (text.trim() && !confirm(`Excluir "${text.trim()}"?`)) return;
      await store.flush(); // a first save may be on its way
      if (store.isSaved(id)) {
        const result = await removeItem(meetingId, kind, id);
        if (result.error) return setError(result.error);
      }
      store.drop(`${kind}:${id}`);
      if (kind === "step") return setSteps((all) => all.filter((s) => s.id !== id));
      setDecisions((all) => all.filter((d) => d.id !== id));
      steps.filter((s) => s.decision_id === id).forEach((s) => editStep(s, { decision_id: null }));
    });

  async function setStatus(action: "start" | "conclude" | "reopen") {
    const result = await changeStatus(meetingId, action);
    if (result.error) {
      setError(result.error);
      return false;
    }
    setMeeting((m) => ({ ...m, status: action === "conclude" ? "done" : "in_progress" }));
    router.refresh();
    return true;
  }

  /** Runs the RPC and returns how many next steps are now tasks, or null on failure. */
  async function convert(stepId: string | null) {
    const result = await createTasks(meetingId, stepId);
    if (!result.links) {
      setError(result.error ?? OFFLINE);
      return null;
    }
    const links = new Map(result.links.map((l) => [l.id, l.task_id]));
    setSteps((all) => all.map((s) => (links.has(s.id) ? { ...s, task_id: links.get(s.id)! } : s)));
    return links.size;
  }

  function createOne(step: Step) {
    const gap = missing(step);
    if (gap) {
      setHint({ id: step.id, text: MISSING_MESSAGE[gap] });
      document.getElementById(`step-${step.id}-${gap}`)?.focus();
      return;
    }
    act(async () => {
      await store.flush();
      // If it could not be saved, the reason is already on screen.
      if (!store.has(`step:${step.id}`)) await convert(step.id);
    });
  }

  /** The database converts what it has, so everything must be saved first. */
  async function savedEverything() {
    await store.flush();
    if (!store.size()) return true;
    setError("Há alterações não salvas. Corrija ou tente salvar de novo antes de continuar.");
    return false;
  }

  const createAll = () => act(async () => void ((await savedEverything()) && (await convert(null))));
  const askToConclude = () => act(async () => void ((await savedEverything()) && setModal("conclude")));

  const conclude = (withTasks: boolean) =>
    act(async () => {
      setModal(null);
      if (!(await savedEverything())) return;
      let total: number | null = steps.filter((s) => s.task_id).length;
      if (withTasks) total = await convert(null);
      if (total === null || !(await setStatus("conclude"))) return;
      setToast(`Reunião concluída · ${total} ${total === 1 ? "tarefa criada" : "tarefas criadas"}`);
      setTimeout(() => setToast(""), 8000);
    });

  const trash = () =>
    act(async () => {
      if (!confirm("Mover esta reunião para a lixeira? As tarefas criadas nela continuam no quadro.")) return;
      const result = await deleteMeeting(meetingId);
      if (result.error) return setError(result.error);
      store.dropAll();
      router.push("/reunioes");
      notify("Reunião movida para a lixeira.", undefined, { href: "/configuracoes/lixeira", label: "Ver lixeira" });
    });

  const toggleParticipant = (id: string, present: boolean) =>
    act(async () => {
      const result = await setParticipant(meetingId, id, present);
      if (result.error) return setError(result.error);
      setParticipants((all) => (present ? [...all, id] : all.filter((p) => p !== id)));
    });

  // ---- lifecycle ------------------------------------------------------------

  /** Server rows replace local ones, except what is being typed or not saved yet. */
  function receive(server: { meeting?: Meeting; decisions?: Decision[]; steps?: Step[] }) {
    const m = server.meeting;
    if (m) {
      setMeeting((old) => ({
        status: m.status,
        title: store.isBusy("title") ? old.title : m.title,
        agenda: store.isBusy("agenda") ? old.agenda : m.agenda,
      }));
    }
    const keep = (kind: string) => (id: string) => !store.isSaved(id) || store.isBusy(`${kind}:${id}`);
    const { decisions: d, steps: s } = server;
    if (d) {
      setDecisions((old) => mergeRows(d, old, keep("decision")));
      d.forEach((row) => store.markSaved(row.id));
    }
    if (s) {
      // task_id always comes from the server, even for a row being edited.
      setSteps((old) => mergeRows(s, old, keep("step")).map((row) => ({ ...row, task_id: s.find((x) => x.id === row.id)?.task_id ?? row.task_id })));
      s.forEach((row) => store.markSaved(row.id));
    }
  }

  const resync = useEffectEvent(async () => {
    const supabase = createClient();
    const [m, d, s] = await Promise.all([
      supabase.from("meetings").select(MEETING_COLUMNS).eq("id", meetingId).maybeSingle(),
      supabase.from("decisions").select(DECISION_COLUMNS).eq("meeting_id", meetingId),
      supabase.from("next_steps").select(STEP_COLUMNS).eq("meeting_id", meetingId),
    ]);
    receive({ meeting: (m.data as Meeting) ?? undefined, decisions: d.data ?? undefined, steps: s.data ?? undefined });
  });

  const onRemote = useEffectEvent((table: "meetings" | "decisions" | "next_steps", row: Record<string, unknown>) => {
    if (table === "meetings") return receive({ meeting: row as unknown as Meeting });
    const kind = table === "decisions" ? "decision" : "step";
    const id = row.id as string;
    store.markSaved(id);
    if (!store.isBusy(`${kind}:${id}`)) {
      if (kind === "decision") setDecisions((all) => upsert(all, row as unknown as Decision).sort((a, b) => a.position - b.position));
      else setSteps((all) => upsert(all, row as unknown as Step).sort((a, b) => a.position - b.position));
    } else if (kind === "step") {
      setSteps((all) => all.map((s) => (s.id === id ? { ...s, task_id: row.task_id as string | null } : s)));
    }
  });

  const onRemoteDelete = useEffectEvent((table: "decisions" | "next_steps", id: string) => {
    if (table === "decisions" && !store.has(`decision:${id}`)) setDecisions((all) => all.filter((d) => d.id !== id));
    if (table === "next_steps" && !store.has(`step:${id}`)) setSteps((all) => all.filter((s) => s.id !== id));
  });

  const restore = useEffectEvent(() => {
    const ops = store.restore();
    ops.forEach(apply);
    if (ops.length) store.flush();
  });

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    // Deferred, so React's double mount in development does not subscribe twice.
    const start = setTimeout(async () => {
      restore();
      await supabase.realtime.setAuth();
      const live = supabase.channel(`ata:${meetingId}`, { config: { presence: { key: userId } } });
      channel = live;
      for (const table of ["meetings", "decisions", "next_steps"] as const) {
        const filter = `${table === "meetings" ? "id" : "meeting_id"}=eq.${meetingId}`;
        for (const event of ["INSERT", "UPDATE"] as const) {
          live.on("postgres_changes" as "system", { event, schema: "public", table, filter }, (p: { new: Record<string, unknown> }) => onRemote(table, p.new));
        }
        // Realtime cannot filter deletes; ids from other meetings simply match nothing.
        if (table !== "meetings") {
          live.on("postgres_changes" as "system", { event: "DELETE", schema: "public", table }, (p: { old: { id: string } }) => onRemoteDelete(table, p.old.id));
        }
      }
      live.on("presence", { event: "sync" }, () => {
        const editing: Record<string, string> = {};
        for (const [key, entries] of Object.entries(live.presenceState<{ name: string; editing: string | null }>())) {
          const latest = entries.at(-1);
          if (key !== userId && latest?.editing) editing[latest.editing] = latest.name;
        }
        setOthers(editing);
      });
      live.subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        store.watchFocus((editing) => void live.track({ name: myName, editing }));
        live.track({ name: myName, editing: store.focused() });
        resync(); // anything that changed before we were listening
      });
    });

    const online = () => void store.flush();
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (store.size()) e.preventDefault();
    };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      clearTimeout(start);
      store.watchFocus(null);
      if (channel) supabase.removeChannel(channel);
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", beforeUnload);
      store.flush(); // leaving the page inside the app
    };
  }, [store, meetingId, userId, myName]);

  /** Ctrl+1/2/3 jumps to a block, Ctrl+D records a decision. */
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || modal) return;
    if (["1", "2", "3"].includes(e.key)) {
      e.preventDefault();
      document.querySelector<HTMLElement>(`#block-${e.key} :is(input, textarea, button)`)?.focus();
    } else if (e.key.toLowerCase() === "d" && !archived) {
      e.preventDefault();
      addDecision();
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // ---- agenda ---------------------------------------------------------------

  const topics = meeting.agenda.length ? meeting.agenda : [{ text: "", level: 0 }];
  const setTopics = (value: AgendaItem[]) => edit({ kind: "agenda", value });

  function topicKey(e: React.KeyboardEvent, i: number) {
    const topic = topics[i];
    const change = (c: Partial<AgendaItem>) => setTopics(topics.map((t, n) => (n === i ? { ...t, ...c } : t)));
    if (e.key === "Enter" && !e.ctrlKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      setTopics([...topics.slice(0, i + 1), { text: "", level: topic.level }, ...topics.slice(i + 1)]);
      focusLater(`topic-${i + 1}`);
    } else if (e.key === "Backspace" && !topic.text && topics.length > 1) {
      e.preventDefault();
      setTopics(topics.filter((_, n) => n !== i));
      focusLater(`topic-${Math.max(0, i - 1)}`);
    } else if (e.key === "Tab" && !e.shiftKey && topic.level === 0 && i > 0 && topic.text) {
      // Only when there is something to indent, so Tab still leaves the list.
      e.preventDefault();
      change({ level: 1 });
    } else if (e.key === "Tab" && e.shiftKey && topic.level === 1) {
      e.preventDefault();
      change({ level: 0 });
    }
  }

  // ---- render ---------------------------------------------------------------

  const open = steps.filter((s) => !s.task_id);
  const ready = open.filter((s) => !missing(s));
  const failures = Object.entries(save.errors);

  const editingBy = (key: string) => others[key] && <span className="text-xs text-info">{others[key]} está editando</span>;
  const itemError = (key: string) => save.errors[key] && <p className="error" role="alert">Não salvo: {save.errors[key]}</p>;
  const blockTitle = "flex items-center gap-2.5 text-lg font-semibold";
  const block = "card space-y-3 p-4 sm:p-6";
  const step = (n: number) => (
    <span aria-hidden className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-sm text-primary tabular-nums">{n}</span>
  );

  return (
    <>
      <div className="mx-auto max-w-3xl space-y-6 print:hidden">
        {archived && <p className="rounded-lg bg-surface-alt p-3 text-muted">Projeto arquivado · somente leitura</p>}

        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-60 flex-1">
              <input
                aria-label="Título da reunião"
                className="page-title w-full rounded-md bg-transparent"
                value={meeting.title}
                maxLength={120}
                readOnly={archived}
                onChange={(e) => edit({ kind: "title", value: e.target.value })}
                onFocus={() => store.focus("title")}
                onBlur={() => store.focus(null)}
              />
            </h1>
            <StatusBadge status={meeting.status} />
            {done && <ShareDialog meetingId={meetingId} canShare={props.canReopen} buttonRef={shareButton} />}
            {!archived && meeting.status === "scheduled" && (
              <button type="button" className="btn-primary" disabled={busy} onClick={() => act(async () => void (await setStatus("start")))}>Iniciar reunião</button>
            )}
            {!archived && meeting.status === "in_progress" && (
              <button type="button" className="btn-primary" disabled={busy} onClick={askToConclude}>Concluir reunião</button>
            )}
            {!archived && done && props.canReopen && (
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => act(async () => void (await setStatus("reopen")))}>Reabrir</button>
            )}
          </div>
          {itemError("title")}
          {editingBy("title")}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            <Link href={`/projetos/${project.id}`} className="font-medium text-primary hover:underline">{project.name}</Link>
            <span>{props.when}</span>
            {!archived && meeting.status === "scheduled" && (
              <Reschedule meetingId={meetingId} start={props.startsLocal} duration={props.duration} />
            )}
            <Avatars people={members.filter((m) => participants.includes(m.id))} />
            {!archived && (
              <details data-menu className="relative">
                <summary className="cursor-pointer text-primary">Editar participantes</summary>
                <fieldset className="card absolute z-10 mt-1 max-h-60 w-56 overflow-y-auto p-3 text-text shadow-float">
                  <legend className="sr-only">Participantes</legend>
                  {members.map((m) => (
                    <label key={m.id} className="flex items-center gap-2 py-1">
                      <input type="checkbox" checked={participants.includes(m.id)} disabled={busy} onChange={(e) => toggleParticipant(m.id, e.target.checked)} />
                      {m.name}
                    </label>
                  ))}
                </fieldset>
              </details>
            )}
            <span>Autor: {props.author}</span>
          </div>
        </header>

        {error && <p className="rounded-lg bg-danger-soft p-3 text-danger" role="alert">{error}</p>}

        {props.previous}

        <section id="block-1" aria-labelledby="agenda-title" className={block}>
          <h2 id="agenda-title" className={blockTitle}>{step(1)} Pauta</h2>
          {done && <p className="text-xs text-muted">A pauta fica travada depois que a reunião é concluída.</p>}
          {!meeting.agenda.length && <p className="text-xs text-muted">O que vai ser conversado. Enter cria outro tópico; Tab indenta.</p>}
          <ul>
            {topics.map((topic, i) => (
              <li key={i} className={`flex items-center gap-2 ${topic.level ? "pl-6" : ""}`}>
                <span aria-hidden className="text-subtle">{topic.level ? "◦" : "•"}</span>
                <input
                  id={`topic-${i}`}
                  aria-label={`Tópico ${i + 1} da pauta${topic.level ? " (subtópico)" : ""}`}
                  className="w-full rounded-md bg-transparent px-1 py-0.5 placeholder:text-subtle"
                  placeholder={agendaLocked ? "" : "Digite um tópico e Enter"}
                  maxLength={500}
                  value={topic.text}
                  readOnly={agendaLocked}
                  onChange={(e) => setTopics(topics.map((t, n) => (n === i ? { ...t, text: e.target.value } : t)))}
                  onKeyDown={agendaLocked ? undefined : (e) => topicKey(e, i)}
                  onFocus={() => store.focus("agenda")}
                  onBlur={() => store.focus(null)}
                />
              </li>
            ))}
          </ul>
          {itemError("agenda")}
          {editingBy("agenda")}
        </section>

        <section id="block-2" aria-labelledby="decisions-title" className={block}>
          <h2 id="decisions-title" className={blockTitle}>{step(2)} Decisões <span className="text-subtle">({decisions.length})</span></h2>
          {!decisions.length && <p className="text-xs text-muted">O que ficou decidido, uma decisão por linha.</p>}
          <ul className="space-y-1">
            {decisions.map((d, i) => (
              <li key={d.id} className="group">
                <div className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
                  <Diamond size={14} aria-hidden className="mt-1 shrink-0 text-primary" />
                  <textarea
                    id={`decision-${d.id}`}
                    aria-label={`Decisão ${i + 1}`}
                    className="field-sizing-content min-w-0 basis-[calc(100%-22px)] resize-none rounded-md bg-transparent px-1 sm:basis-auto sm:flex-1"
                    rows={1}
                    maxLength={500}
                    placeholder="O que foi decidido? Enter salva"
                    value={d.text}
                    readOnly={archived}
                    onChange={(e) => edit({ kind: "decision", row: { id: d.id, text: e.target.value, position: d.position } })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        e.currentTarget.blur();
                        store.flush();
                      }
                    }}
                    onFocus={() => store.focus(`decision:${d.id}`)}
                    onBlur={() => leave("decision", d.id, !d.text.trim())}
                  />
                  <span className="ml-[22px] shrink-0 self-center whitespace-nowrap text-xs text-subtle sm:ml-0 sm:self-start" title={nameOf(d.created_by)}>
                    {initials(nameOf(d.created_by) ?? "?")} · {time(d.created_at)}
                  </span>
                  {!archived && (
                    <span className="flex shrink-0 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      <button type="button" className="btn-ghost h-6 px-1" title="Criar próximo passo desta decisão" aria-label="Criar próximo passo desta decisão" onClick={() => addStep(d.id)}>
                        <ListPlus size={16} aria-hidden />
                      </button>
                      <button type="button" className="btn-ghost h-6 px-1" aria-label="Excluir decisão" disabled={busy} onClick={() => remove("decision", d.id, d.text)}>
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </span>
                  )}
                </div>
                {itemError(`decision:${d.id}`)}
                {editingBy(`decision:${d.id}`)}
              </li>
            ))}
          </ul>
          {!archived && (
            <button type="button" className="btn-ghost" onClick={addDecision}>
              <Plus size={16} aria-hidden /> Registrar decisão
            </button>
          )}
        </section>

        <section id="block-3" aria-labelledby="steps-title" className={block}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="steps-title" className={blockTitle}>{step(3)} Próximos passos</h2>
            {!archived && ready.length > 0 && (
              <button type="button" className="btn-secondary" disabled={busy} onClick={createAll}>
                Criar todas ({ready.length})
              </button>
            )}
          </div>
          {!steps.length && <p className="text-xs text-muted">O que fazer, quem faz e até quando. Cada item vira uma tarefa com um clique.</p>}
          {steps.length > 0 && (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {steps.map((s) => {
                const key = `step:${s.id}`;
                const decision = decisions.findIndex((d) => d.id === s.decision_id);
                const locked = archived || !!s.task_id; // once it is a task, edit the task
                return (
                  <li
                    key={s.id}
                    className="space-y-2 p-3"
                    onFocus={() => store.focus(key)}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget)) leave("step", s.id, !s.text.trim() && !s.assignee_id && !s.due_date);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !locked && !busy) {
                        e.preventDefault();
                        createOne(s);
                      }
                    }}
                  >
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="basis-full">
                        <span className="label text-xs">O quê</span>
                        <textarea
                          id={`step-${s.id}-text`}
                          className="input field-sizing-content resize-none"
                          rows={1}
                          // Uma linha só no conteúdo; Ctrl+Enter continua criando a tarefa.
                          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                          maxLength={140}
                          placeholder="O que precisa ser feito?"
                          value={s.text}
                          readOnly={locked}
                          onChange={(e) => editStep(s, { text: e.target.value })}
                        />
                      </label>
                      <label className="min-w-40 flex-1">
                        <span className="label text-xs">Quem</span>
                        {/* ponytail: native select (type to jump); a search combobox if teams get big. */}
                        <select
                          id={`step-${s.id}-assignee`}
                          className={`input ${!s.assignee_id && !locked ? "bg-warning-soft text-warning" : ""}`}
                          value={s.assignee_id ?? ""}
                          disabled={locked}
                          onChange={(e) => editStep(s, { assignee_id: e.target.value || null })}
                        >
                          <option value="">quem?</option>
                          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                          {s.assignee_id && !nameOf(s.assignee_id) && <option value={s.assignee_id}>Ex-membro</option>}
                        </select>
                      </label>
                      <label className="w-40">
                        <span className="label text-xs">{s.due_date || locked ? "Até quando" : "Até quando: prazo?"}</span>
                        <input
                          id={`step-${s.id}-due`}
                          type="date"
                          className={`input ${!s.due_date && !locked ? "bg-warning-soft text-warning" : ""}`}
                          value={s.due_date ?? ""}
                          disabled={locked}
                          onChange={(e) => editStep(s, { due_date: e.target.value || null })}
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {decision >= 0 && (
                        <span className="badge bg-primary-soft text-primary" title={decisions[decision].text}>
                          <Diamond size={12} aria-hidden /> ligado à decisão {decision + 1}
                        </span>
                      )}
                      {!locked && !s.due_date &&
                        ([["Hoje", today], ["Amanhã", addDays(today, 1)], ["Próxima segunda", nextMonday(today)]] as const).map(([label, date]) => (
                          <button key={label} type="button" className="btn-ghost h-6 px-2 text-primary" onClick={() => editStep(s, { due_date: date })}>
                            {label}
                          </button>
                        ))}
                      {editingBy(key)}
                      <span className="ml-auto flex flex-wrap items-center gap-2">
                        {s.task_id ? (
                          <>
                            <span className="badge bg-success-soft text-success"><Check size={12} aria-hidden /> Tarefa criada no quadro</span>
                            <Link className="btn-ghost h-8 text-primary" href={`/projetos/${project.id}/quadro?tarefa=${s.task_id}`}>Ver tarefa</Link>
                          </>
                        ) : !archived && (
                          <>
                            <button type="button" className="btn-ghost h-8 px-2" aria-label="Excluir próximo passo" disabled={busy} onClick={() => remove("step", s.id, s.text)}>
                              <Trash2 size={16} aria-hidden />
                            </button>
                            <button type="button" className="btn-secondary h-8" disabled={busy} onClick={() => createOne(s)}>Criar tarefa →</button>
                          </>
                        )}
                      </span>
                    </div>
                    {hint?.id === s.id && <p className="error flex items-center gap-1" role="alert"><TriangleAlert size={12} aria-hidden /> {hint.text}</p>}
                    {itemError(key)}
                  </li>
                );
              })}
            </ul>
          )}
          {!archived && (
            <button type="button" className="btn-ghost" onClick={() => addStep()}>
              <Plus size={16} aria-hidden /> Adicionar próximo passo
            </button>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              <FileDown size={16} aria-hidden /> Exportar ata em PDF
            </button>
            {!archived && (
              <button type="button" className="btn-ghost text-danger" disabled={busy} onClick={trash}>Excluir reunião</button>
            )}
          </div>
          <div className="text-xs text-subtle" aria-live="polite">
            {failures.length ? (
              <span className="flex flex-wrap items-center gap-2 text-danger">
                <TriangleAlert size={14} aria-hidden /> Há alterações não salvas.
                <button type="button" className="btn-secondary h-8" onClick={() => store.flush()}>Tentar novamente</button>
                <button
                  type="button"
                  className="btn-ghost h-8"
                  onClick={() => {
                    if (!confirm("Descartar o que não foi salvo? O texto digitado será perdido.")) return;
                    store.dropAll();
                    location.reload();
                  }}
                >
                  Descartar
                </button>
              </span>
            ) : save.saving || save.unsaved ? (
              "Salvando…"
            ) : save.savedAt ? (
              `Salvo automaticamente · ${time(save.savedAt)}`
            ) : (
              "Salvamento automático"
            )}
          </div>
        </footer>
      </div>

      <Modal open={modal === "start"} onClose={() => setModal(null)} title="Iniciar a reunião?">
        <p className="mb-4">Ela está agendada para hoje.</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Agora não</button>
          <button type="button" className="btn-primary" autoFocus onClick={() => { setModal(null); act(async () => void (await setStatus("start"))); }}>
            Iniciar reunião
          </button>
        </div>
      </Modal>

      {/* T-16 */}
      <Modal
        open={modal === "conclude"}
        onClose={() => setModal(null)}
        title={open.length ? `${open.length} ${open.length === 1 ? "próximo passo ainda não virou" : "próximos passos ainda não viraram"} tarefa` : "Concluir a reunião?"}
      >
        {open.length ? (
          <ul className="mb-4 list-disc pl-5">
            {open.map((s) => {
              const gap = missing(s);
              return (
                <li key={s.id}>
                  {s.text || "Sem descrição"} — {gap === "text" ? "falta descrição" : gap === "assignee" ? "falta responsável" : gap === "due" ? "falta prazo" : "pronto para criar"}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mb-4">A pauta será travada.</p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {open.length ? (
            <>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  const first = open.find((s) => missing(s)) ?? open[0];
                  setModal(null);
                  // after the dialog gives focus back to the button that opened it
                  setTimeout(() => document.getElementById(`step-${first.id}-${missing(first) ?? "text"}`)?.focus(), 50);
                }}
              >
                Revisar
              </button>
              <button type="button" className={ready.length ? "btn-secondary" : "btn-primary"} disabled={busy} onClick={() => conclude(false)}>
                Concluir mesmo assim
              </button>
              {ready.length > 0 && (
                <button type="button" className="btn-primary" disabled={busy} onClick={() => conclude(true)}>
                  Criar as completas e concluir
                </button>
              )}
            </>
          ) : (
            <>
              <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancelar</button>
              <button type="button" className="btn-primary" disabled={busy} onClick={() => conclude(false)}>Concluir</button>
            </>
          )}
        </div>
      </Modal>

      {toast && (
        <div role="status" className="card fixed bottom-4 right-4 z-20 flex flex-wrap items-center gap-3 p-4 shadow-float print:hidden">
          <Check size={16} aria-hidden className="text-success" /> {toast}
          <button type="button" className="btn-secondary h-8" onClick={() => window.print()}>Exportar ata em PDF</button>
          {props.canReopen && (
            <button type="button" className="btn-primary h-8" onClick={() => { setToast(""); shareButton.current?.click(); }}>
              Compartilhar com o cliente
            </button>
          )}
        </div>
      )}

      <PrintView
        workspace={workspace}
        project={project.name}
        title={meeting.title}
        when={props.when}
        author={props.author}
        participants={members.filter((m) => participants.includes(m.id))}
        agenda={meeting.agenda}
        decisions={decisions}
        steps={steps}
        members={members}
        printedOn={today.split("-").reverse().join("/")}
      />
    </>
  );
}
