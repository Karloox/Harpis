"use client";

import { EditorContent, useEditor, useEditorState, type Content, type Editor } from "@tiptap/react";
import { useState } from "react";
import styles from "@/components/documents/documents.module.css";
import { extensions } from "@/components/documents/extensions";
import { DocumentHeader } from "@/components/documents/viewer";
import { ActionForm } from "@/components/shell/action-form";
import { saveTemplate } from "../../actions";

const TOOLS: [label: string, node: string, attrs: Record<string, unknown> | undefined, run: (e: Editor) => void][] = [
  ["Título 1", "heading", { level: 1 }, (e) => e.chain().focus().toggleHeading({ level: 1 }).run()],
  ["Título 2", "heading", { level: 2 }, (e) => e.chain().focus().toggleHeading({ level: 2 }).run()],
  ["Título 3", "heading", { level: 3 }, (e) => e.chain().focus().toggleHeading({ level: 3 }).run()],
  ["Negrito", "bold", undefined, (e) => e.chain().focus().toggleBold().run()],
  ["Itálico", "italic", undefined, (e) => e.chain().focus().toggleItalic().run()],
  ["Lista", "bulletList", undefined, (e) => e.chain().focus().toggleBulletList().run()],
  ["Numerada", "orderedList", undefined, (e) => e.chain().focus().toggleOrderedList().run()],
  ["Checklist", "taskList", undefined, (e) => e.chain().focus().toggleTaskList().run()],
  ["Citação", "blockquote", undefined, (e) => e.chain().focus().toggleBlockquote().run()],
  ["Divisor", "horizontalRule", undefined, (e) => e.chain().focus().setHorizontalRule().run()],
];

export function TemplateEditor({ template, company, logo }: {
  template: { id: string; name: string; content: unknown };
  company: string;
  logo: string | null;
}) {
  const [name, setName] = useState(template.name);
  const [json, setJson] = useState(() => JSON.stringify(template.content));
  const editor = useEditor({
    extensions,
    content: template.content as Content,
    immediatelyRender: false,
    editorProps: { attributes: { "aria-label": "Conteúdo do modelo", role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => setJson(JSON.stringify(editor.getJSON())),
  });
  const active = useEditorState({
    editor,
    selector: ({ editor }) => TOOLS.map(([, node, attrs]) => editor?.isActive(node, attrs) ?? false),
  });

  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-info-soft p-3 font-semibold">Editando modelo</p>
      <div>
        <label className="label" htmlFor="nome">Nome do modelo</label>
        <input id="nome" className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </div>
      <figure className="card p-4">
        <figcaption className="text-xs text-subtle">Prévia do cabeçalho automático</figcaption>
        <DocumentHeader data={{ company, logo, project: "—", title: name, author: "—", date: "—", version: "0.1" }}>
          <p className="text-xl font-semibold">Título do documento</p>
        </DocumentHeader>
      </figure>
      <div role="toolbar" aria-label="Formatação" className="flex flex-wrap gap-1">
        {TOOLS.map(([label, , , run], i) => (
          <button key={label} type="button" aria-pressed={active?.[i] ?? false}
            className={`btn-secondary !h-8 !px-2 ${active?.[i] ? "!bg-primary-soft text-primary" : ""}`}
            onClick={() => editor && run(editor)}>
            {label}
          </button>
        ))}
      </div>
      <div className="card p-4"><EditorContent editor={editor} className={styles.body} /></div>
      <ActionForm action={saveTemplate}>
        <input type="hidden" name="id" value={template.id} />
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="content" value={json} />
        <button className="btn-primary">Salvar modelo</button>
      </ActionForm>
    </div>
  );
}
