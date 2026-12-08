"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "./documents.module.css";
import { extensions } from "./extensions";
import { headingsOf, pdfName, type DocJson } from "./format";

export type HeaderData = {
  company: string;
  logo: string | null;
  project: string;
  title: string;
  author: string;
  date: string;
  version: string;
};

/** RN-019: filled by the system, never edited in the body. */
export function DocumentHeader({ data, children }: { data: HeaderData; children?: React.ReactNode }) {
  return (
    <header className="mb-6 border-b border-border pb-4">
      <div className="mb-3 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote logo of unknown host */}
        {data.logo && <img src={data.logo} alt="" className="h-10 max-w-40 object-contain" />}
        <span className="font-semibold uppercase tracking-wide">{data.company}</span>
      </div>
      {children ?? <h1 className="page-title">{data.title}</h1>}
      <p className="mt-1 text-muted">
        Projeto: {data.project} · Autor: {data.author} · Atualizado: {data.date} · Versão {data.version}
      </p>
    </header>
  );
}

export function ReadOnly({ content, onReady }: { content: DocJson; onReady?: () => void }) {
  const editor = useEditor({ extensions, content, editable: false, immediatelyRender: false, onCreate: onReady });
  return <EditorContent editor={editor} />;
}

export type PrintJob = { header: HeaderData; content: DocJson; toc: boolean; generated: string; brand: string };

/** Mounts the document straight under <body>, opens the print dialog, then unmounts. */
export function PrintView({ job, onDone }: { job: PrintJob; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function print() {
    timer.current = setTimeout(async () => {
      const images = [...(root.current?.querySelectorAll("img") ?? [])];
      await Promise.all(images.map((i) => i.decode().catch(() => {})));
      const previous = document.title;
      document.title = pdfName(job.header.project, job.header.title, job.header.version);
      window.addEventListener("afterprint", () => { document.title = previous; onDone(); }, { once: true });
      window.print();
    }, 100); // EditorContent attaches the editor DOM after onCreate
  }

  // ponytail: "Página X de Y" uses @page margin boxes (Chrome/Edge 131+); other browsers print without it.
  const page = `@page { size: A4; margin: 18mm 16mm 20mm; @bottom-center { content: "Página " counter(page) " de " counter(pages) " · Gerado pelo Harpis em ${job.generated}"; font-size: 9pt; color: #475569; } }`;
  const headings = job.toc ? headingsOf(job.content) : [];

  return createPortal(
    <div ref={root} className={styles.printRoot} style={{ "--brand": job.brand } as React.CSSProperties}>
      <style>{page}</style>
      <DocumentHeader data={job.header} />
      {headings.length > 0 && (
        <nav className="mb-6">
          <h2 className="mb-2 font-semibold">Sumário</h2>
          <ul>
            {headings.map((h, i) => (
              <li key={i} style={{ paddingLeft: (h.level - 1) * 16 }}>{h.text}</li>
            ))}
          </ul>
        </nav>
      )}
      <div className={styles.body}>
        <ReadOnly content={job.content} onReady={print} />
      </div>
    </div>,
    document.body,
  );
}
