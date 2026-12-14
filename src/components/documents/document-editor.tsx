"use client";

import { codeOf, wsPath } from "@/lib/links";
import { addColumnAfter, addRowAfter, deleteColumn, deleteRow, deleteTable } from "@tiptap/pm/tables";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { Bold, Check, Italic, Link2, List, MoreHorizontal, Plus, X } from "lucide-react";
import Link from "@/components/ws-link";
import { useRouter } from "@/components/ws-link";
import { useEffect, useRef, useState } from "react";
import {
  createTaskFromDocument, deleteDocument, duplicateDocument, moveDocument, publishDocument, saveDocument, type Meta,
} from "@/app/(app)/e/[codigo]/documentos/actions";
import { Modal } from "@/components/modal";
import { createAutosave, type SaveState } from "./autosave";
import styles from "./documents.module.css";
import { extensions } from "./extensions";
import { fullDate, markerKey, versionLabel, type DocJson } from "./format";
import { StatusBadge } from "./status-badge";
import { DocumentHeader, PrintView, ReadOnly, type HeaderData, type PrintJob } from "./viewer";

export type Version = {
  id: string;
  version: string;
  title: string;
  content: DocJson;
  note: string | null;
  author: string;
  published_at: string;
};
export type DocTask = { id: string; project_id: string; title: string; description: string | null; status: string };

type Props = {
  doc: Meta & { id: string; title: string; content: DocJson };
  workspace: { name: string; logo_url: string | null; brand_color: string; timezone: string };
  author: string;
  projects: { id: string; name: string; archived: boolean }[];
  versions: Version[];
  tasks: DocTask[];
};

const TASK_STATUS: Record<string, string> = { todo: "A fazer", doing: "Fazendo", done: "Feito" };

function markers(tasks: DocTask[]) {
  return (state: Editor["state"]) => {
    const pending = new Map(tasks.map((t) => [t, markerKey(t)]));
    const found: Decoration[] = [];
    // ponytail: matched by text, so editing the excerpt drops the marker; store a node id if that matters.
    state.doc.descendants((node, pos) => {
      if (!node.isTextblock) return true;
      const text = node.textContent.replace(/\s+/g, " ");
      for (const [task, key] of pending) {
        if (!text.includes(key)) continue;
        pending.delete(task);
        found.push(Decoration.widget(pos + node.nodeSize - 1, () => {
          const a = document.createElement("a");
          a.className = "task-marker";
          a.href = wsPath(codeOf(location.pathname), `/projetos/${task.project_id}/quadro?tarefa=${task.id}`);
          a.contentEditable = "false";
          a.textContent = "✓";
          a.title = `Tarefa: ${task.title} · ${TASK_STATUS[task.status] ?? task.status}`;
          a.setAttribute("aria-label", a.title);
          return a;
        }, { side: 1, key: `${task.id}-${task.status}-${task.title}` }));
      }
      return false;
    });
    return DecorationSet.create(state.doc, found);
  };
}

/** Downscaled JPEG kept inside the document. ponytail: no storage bucket in the schema; move to Storage when one exists. */
async function imageDataUrl(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function editLink(editor: Editor) {
  const url = window.prompt("Endereço do link (deixe vazio para remover)", editor.getAttributes("link").href ?? "https://");
  if (url === null) return;
  const chain = editor.chain().focus().extendMarkRange("link");
  if (!url.trim() || url === "https://") chain.unsetLink().run();
  else if (editor.state.selection.empty && !editor.isActive("link")) {
    chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
  } else chain.setLink({ href: url }).run();
}

export function DocumentEditor({ doc, workspace, author, projects, versions, tasks }: Props) {
  const router = useRouter();
  const [meta, setMeta] = useState<Meta>(doc);
  const project = projects.find((p) => p.id === meta.project_id)!;
  const [title, setTitle] = useState(doc.title);
  const [content, setContent] = useState(doc.content);
  const [save, setSave] = useState<SaveState>({ state: "saved" });
  const [broken, setBroken] = useState(false);
  const [notice, setNotice] = useState<{ error?: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<"publish" | "export" | "move" | "delete" | "blocks" | null>(null);
  const [history, setHistory] = useState(false);
  const [viewing, setViewing] = useState<Version | null>(null);
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);
  const [menu, setMenu] = useState<{ top: number } | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const archived = project.archived;
  const readOnly = archived || broken;

  const [saver] = useState(() =>
    createAutosave<Meta>({
      key: `harpis:documento:${doc.id}`,
      initial: { title: doc.title, content: doc.content },
      base: doc.updated_at,
      // A title being retyped must not block saving the body.
      save: (draft, base) =>
        saveDocument({
          id: doc.id,
          title: draft.title.trim().length >= 2 ? draft.title : doc.title,
          content: JSON.stringify(draft.content),
          base,
        }),
      onState: setSave,
      onSaved: setMeta,
    }),
  );

  const editor = useEditor({
    extensions,
    content,
    editable: !readOnly,
    immediatelyRender: false,
    enableContentCheck: true,
    onContentError: ({ editor }) => {
      editor.setEditable(false);
      setBroken(true);
    },
    onCreate: ({ editor }) => {
      if (readOnly) return;
      const left = saver.restore();
      if (!left) return;
      editor.commands.setContent(left.content, { emitUpdate: false });
      setContent(left.content);
      setTitle(left.title);
      setNotice({ text: "Recuperamos alterações que ainda não tinham sido salvas." });
      void saver.flush();
    },
    onUpdate: ({ editor }) => {
      if (broken) return;
      const next = editor.getJSON() as DocJson;
      setContent(next);
      saver.change({ content: next });
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to, empty } = editor.state.selection;
      if (empty || !editor.isEditable || !wrapper.current || !editor.state.doc.textBetween(from, to).trim()) return setMenu(null);
      setMenu({ top: editor.view.coordsAtPos(to).bottom - wrapper.current.getBoundingClientRect().top + 6 });
    },
    editorProps: {
      attributes: { "aria-label": "Conteúdo do documento" },
      decorations: markers(tasks),
      // "/" on an empty line opens the block menu (also works on phone keyboards).
      handleTextInput: (view, _from, _to, text) => {
        const { $from, empty } = view.state.selection;
        if (text !== "/" || !empty || $from.parent.type.name !== "paragraph" || $from.parent.content.size) return false;
        setDialog("blocks");
        return true;
      },
    },
  });

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!saver.dirty()) return;
      e.preventDefault();
      void saver.flush();
    };
    const online = () => void saver.flush();
    window.addEventListener("beforeunload", warn);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("online", online);
      void saver.flush(); // leaving the page inside the app
    };
  }, [saver]);

  /** Runs a server action after the pending text is saved. */
  async function act<T extends { ok: boolean; error?: string }>(action: () => Promise<T>, done: (r: Extract<T, { ok: true }>) => void) {
    setBusy(true);
    setNotice(null);
    try {
      if (!(await saver.flush())) {
        setNotice({ error: true, text: "Salve o documento antes de continuar. Seu texto continua aqui." });
        return;
      }
      const result = await action();
      if (result.ok) done(result as Extract<T, { ok: true }>);
      else setNotice({ error: true, text: result.error! });
    } catch {
      setNotice({ error: true, text: "Não foi possível concluir. Verifique a conexão." });
    } finally {
      setBusy(false);
      setDialog(null);
    }
  }

  const applyMeta = ({ meta }: { meta: Meta }) => {
    saver.rebase(meta.updated_at);
    setMeta(meta);
  };

  const header = (v?: Version): HeaderData => ({
    company: workspace.name,
    logo: workspace.logo_url,
    project: project.name,
    title: v?.title ?? title,
    author,
    date: fullDate(v?.published_at ?? meta.updated_at, workspace.timezone),
    version: v?.version ?? versionLabel(meta),
  });

  const print = (v: Version | undefined, toc: boolean) =>
    setPrintJob({
      header: header(v),
      content: v?.content ?? content,
      toc,
      generated: fullDate(new Date(), workspace.timezone),
      brand: workspace.brand_color,
    });

  const dirty = save.state !== "saved";

  function blocks() {
    if (!editor) return [];
    const c = () => editor.chain().focus();
    const emptyCell = { type: "tableCell", content: [{ type: "paragraph" }] };
    const row = (type: string) => ({ type: "tableRow", content: Array.from({ length: 3 }, () => ({ ...emptyCell, type })) });
    const list: [string, () => void][] = [
      ["Parágrafo", () => c().setParagraph().run()],
      ["Título 1", () => c().setHeading({ level: 1 }).run()],
      ["Título 2", () => c().setHeading({ level: 2 }).run()],
      ["Título 3", () => c().setHeading({ level: 3 }).run()],
      ["Lista com marcadores", () => c().toggleBulletList().run()],
      ["Lista numerada", () => c().toggleOrderedList().run()],
      ["Checklist", () => c().toggleTaskList().run()],
      ["Citação", () => c().toggleBlockquote().run()],
      ["Tabela", () => c().insertContent({ type: "table", content: [row("tableHeader"), row("tableCell"), row("tableCell")] }).run()],
      ["Divisor", () => c().setHorizontalRule().run()],
      ["Imagem", () => document.getElementById("imagem")?.click()],
      ["Link", () => editLink(editor)],
    ];
    if (editor.isActive("table")) {
      const table = (command: typeof addRowAfter) => () => {
        command(editor.state, editor.view.dispatch);
        editor.view.focus();
      };
      list.push(
        ["Tabela: nova linha", table(addRowAfter)],
        ["Tabela: nova coluna", table(addColumnAfter)],
        ["Tabela: excluir linha", table(deleteRow)],
        ["Tabela: excluir coluna", table(deleteColumn)],
        ["Excluir tabela", table(deleteTable)],
      );
    }
    return list;
  }

  async function insertImage(file: File | undefined) {
    if (!file || !editor) return;
    try {
      const src = await imageDataUrl(file);
      if (src.length + JSON.stringify(editor.getJSON()).length > 850_000) {
        setNotice({ error: true, text: "Não cabe mais essa imagem no documento. Use uma menor." });
        return;
      }
      editor.chain().focus().insertContent({ type: "image", attrs: { src, alt: file.name } }).run();
    } catch {
      setNotice({ error: true, text: "Não foi possível ler a imagem." });
    }
  }

  function createTask() {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const excerpt = editor.state.doc.textBetween(from, to, "\n");
    setMenu(null);
    void act(() => createTaskFromDocument(doc.id, excerpt), (r) => setNotice({ text: `Tarefa criada: ${r.title}` }));
  }

  return (
    <div className={styles.page}>
      <nav aria-label="Trilha" className="mb-2 text-muted">
        <Link href={`/projetos/${project.id}`} className="hover:underline">{project.name}</Link> ›{" "}
        <Link href="/documentos" className="hover:underline">Documentos</Link> › {title}
      </nav>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={meta.status} version={versionLabel(meta)} withLabel />
        <span role="status" className="text-xs text-muted">
          {readOnly ? "Somente leitura" : { saved: "Salvo", pending: "Alterações não salvas", saving: "Salvando…", error: "Não salvo" }[save.state]}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" onClick={() => setHistory(true)}>Histórico</button>
          <button type="button" className="btn-secondary" onClick={() => setDialog("export")}>Exportar PDF</button>
          {!readOnly && (
            <>
              <button
                type="button"
                className="btn-primary"
                disabled={busy || (meta.status === "published" && !dirty)}
                onClick={() => setDialog("publish")}
              >
                Publicar versão
              </button>
              <details data-menu className="relative">
                <summary className="btn-ghost list-none" aria-label="Mais ações"><MoreHorizontal size={16} aria-hidden /></summary>
                <div className="card absolute right-0 z-20 flex w-56 flex-col p-1 shadow-float" onClick={(e) => e.currentTarget.closest("details")!.removeAttribute("open")}>
                  <button type="button" className="btn-ghost justify-start" disabled={busy} onClick={() => act(() => duplicateDocument(doc.id), (r) => router.push(`/documentos/${r.id}`))}>Duplicar</button>
                  <button type="button" className="btn-ghost justify-start" onClick={() => setDialog("move")}>Mover para outro projeto</button>
                  <button type="button" className="btn-ghost justify-start text-danger" onClick={() => setDialog("delete")}>Excluir</button>
                </div>
              </details>
            </>
          )}
        </div>
      </div>

      {archived && <p className="mb-3 rounded-md bg-warning-soft p-3">Projeto arquivado: o documento é somente leitura.</p>}
      {broken && <p role="alert" className="mb-3 rounded-md bg-danger-soft p-3 text-danger">Este documento tem blocos que o editor não reconhece. Nada será salvo, para não apagar conteúdo.</p>}
      {save.state === "error" && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-danger-soft p-3 text-danger">
          <span>{save.error} Seu texto continua nesta tela.</span>
          {save.conflict ? (
            <>
              <button type="button" className="btn-secondary text-text" onClick={() => { saver.rebase(save.conflict!); void saver.flush(); }}>Salvar a minha versão</button>
              <button
                type="button"
                className="btn-secondary text-text"
                onClick={() => {
                  if (!window.confirm("Descartar o seu texto não salvo e carregar a versão atual?")) return;
                  saver.discard();
                  window.location.reload();
                }}
              >
                Descartar a minha
              </button>
            </>
          ) : (
            <button type="button" className="btn-secondary text-text" onClick={() => saver.flush()}>Tentar de novo</button>
          )}
        </div>
      )}
      {notice && (
        <p role={notice.error ? "alert" : "status"} className={`mb-3 rounded-md p-3 ${notice.error ? "bg-danger-soft text-danger" : "bg-success-soft text-success"}`}>
          {notice.text}
        </p>
      )}

      {viewing && (
        <article className="card p-4 sm:p-8">
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md bg-surface-alt p-3">
            <span>Versão {viewing.version} (somente leitura)</span>
            <button type="button" className="btn-secondary ml-auto" onClick={() => print(viewing, false)}>Exportar esta versão em PDF</button>
            <button type="button" className="btn-primary" onClick={() => setViewing(null)}>Voltar para a atual</button>
          </div>
          <DocumentHeader data={header(viewing)} />
          <div className={styles.body}><ReadOnly key={viewing.id} content={viewing.content} /></div>
        </article>
      )}

      {/* Stays mounted behind a version view so the editor keeps its text and undo history. */}
      <article className="card p-4 sm:p-8" hidden={!!viewing}>
        <DocumentHeader data={header()}>
          <label className="sr-only" htmlFor="titulo">Título do documento</label>
          <input
            id="titulo"
            className="page-title w-full bg-transparent"
            value={title}
            maxLength={140}
            readOnly={readOnly}
            aria-invalid={title.trim().length < 2}
            onChange={(e) => { setTitle(e.target.value); saver.change({ title: e.target.value }); }}
          />
          {title.trim().length < 2 && <p className="error">O título precisa de pelo menos 2 caracteres.</p>}
        </DocumentHeader>

        {!readOnly && (
          <button type="button" className="btn-ghost mb-2" onClick={() => setDialog("blocks")}>
            <Plus size={16} aria-hidden /> Inserir bloco <span className="text-subtle">(ou digite /)</span>
          </button>
        )}
        <div ref={wrapper} className={`relative ${styles.body}`}>
          <EditorContent editor={editor} />
          {menu && editor && (
            <div role="toolbar" aria-label="Seleção" className="card absolute left-0 z-10 flex flex-wrap gap-1 p-1 shadow-float" style={{ top: menu.top }} onMouseDown={(e) => e.preventDefault()}>
              <button type="button" className="btn-ghost text-primary" disabled={busy} onClick={createTask}><Check size={16} aria-hidden /> Criar tarefa</button>
              <button type="button" className="btn-ghost px-2" aria-label="Negrito" onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} aria-hidden /></button>
              <button type="button" className="btn-ghost px-2" aria-label="Itálico" onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} aria-hidden /></button>
              <button type="button" className="btn-ghost px-2" aria-label="Link" onClick={() => editLink(editor)}><Link2 size={16} aria-hidden /></button>
              <button type="button" className="btn-ghost px-2" aria-label="Lista com marcadores" onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} aria-hidden /></button>
            </div>
          )}
        </div>
        <input
          id="imagem"
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => { void insertImage(e.target.files?.[0]); e.target.value = ""; }}
        />
      </article>

      <Modal open={dialog === "blocks"} onClose={() => setDialog(null)} title="Inserir bloco">
        <div className="grid grid-cols-2 gap-2">
          {dialog === "blocks" && blocks().map(([label, run]) => (
            <button key={label} type="button" className="btn-secondary h-auto min-h-9" onClick={() => { setDialog(null); run(); }}>{label}</button>
          ))}
        </div>
        <button type="button" className="btn-ghost mt-3" onClick={() => setDialog(null)}>Fechar</button>
      </Modal>

      <Modal open={dialog === "publish"} onClose={() => setDialog(null)} title="Publicar versão">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const note = String(new FormData(e.currentTarget).get("note"));
            void act(() => publishDocument(doc.id, note), applyMeta);
          }}
        >
          <label className="label" htmlFor="nota">O que mudou nesta versão? (opcional)</label>
          <textarea id="nota" name="note" className="input" rows={3} maxLength={500} />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setDialog(null)}>Cancelar</button>
            <button className="btn-primary" disabled={busy}>Publicar {meta.version_major + 1}.0</button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === "export"} onClose={() => setDialog(null)} title="Exportar PDF">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setDialog(null);
            print(versions.find((v) => v.id === data.get("version")), data.has("toc"));
          }}
        >
          <div>
            <label className="label" htmlFor="versao">Versão</label>
            <select id="versao" name="version" className="input" defaultValue={viewing?.id ?? ""}>
              <option value="">Atual ({versionLabel(meta)})</option>
              {versions.map((v) => <option key={v.id} value={v.id}>{v.version}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" name="toc" /> Incluir sumário</label>
          <div>
            <label className="label" htmlFor="papel">Tamanho do papel</label>
            <select id="papel" className="input"><option>A4</option></select>
          </div>
          <p className="text-xs text-muted">Na janela de impressão, escolha “Salvar como PDF”.</p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setDialog(null)}>Cancelar</button>
            <button className="btn-primary">Exportar</button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === "move"} onClose={() => setDialog(null)} title="Mover para outro projeto">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const target = String(new FormData(e.currentTarget).get("project"));
            void act(() => moveDocument(doc.id, target), (r) => { applyMeta(r); setNotice({ text: "Documento movido." }); });
          }}
        >
          <label className="label" htmlFor="destino">Projeto</label>
          <select id="destino" name="project" className="input" required>
            {projects.filter((p) => !p.archived && p.id !== meta.project_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setDialog(null)}>Cancelar</button>
            <button className="btn-primary" disabled={busy}>Mover</button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === "delete"} onClose={() => setDialog(null)} title="Excluir documento">
        <p>“{title}” vai para a lixeira e pode ser restaurado por 30 dias.</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setDialog(null)}>Cancelar</button>
          <button type="button" className="btn-danger" disabled={busy} onClick={() => act(() => deleteDocument(doc.id), () => router.push("/documentos"))}>Excluir</button>
        </div>
      </Modal>

      {history && (
        <dialog
          ref={(d) => { if (d && !d.open) d.showModal(); }}
          onClose={() => setHistory(false)}
          aria-label="Histórico de versões"
          className="m-0 ml-auto h-dvh max-h-none w-[min(360px,100vw)] overflow-y-auto bg-surface p-4 text-text shadow-float backdrop:bg-text/40"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Histórico de versões</h2>
            <button type="button" className="btn-ghost px-2" aria-label="Fechar" onClick={() => setHistory(false)}><X size={16} aria-hidden /></button>
          </div>
          {versions.length === 0 && <p className="text-muted">Nenhuma versão publicada ainda.</p>}
          <ul className="space-y-2">
            {versions.map((v) => (
              <li key={v.id}>
                <button type="button" className="card w-full cursor-pointer p-3 text-left hover:bg-surface-alt" onClick={() => { setViewing(v); setHistory(false); }}>
                  <span className="font-semibold">Versão {v.version}</span>
                  <span className="block text-muted">{fullDate(v.published_at, workspace.timezone)} · {v.author}</span>
                  {v.note && <span className="block">{v.note}</span>}
                </button>
              </li>
            ))}
          </ul>
        </dialog>
      )}

      {printJob && <PrintView job={printJob} onDone={() => setPrintJob(null)} />}
    </div>
  );
}
