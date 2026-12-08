export type DocJson = { type: string; text?: string; attrs?: Record<string, unknown>; content?: DocJson[] };

export const EMPTY_DOC: DocJson = { type: "doc", content: [{ type: "paragraph" }] };

/** Templates and old rows may hold `{}`, which Tiptap rejects. */
export const asDoc = (json: unknown): DocJson => ((json as DocJson | null)?.type === "doc" ? (json as DocJson) : EMPTY_DOC);

export const versionLabel = (d: { version_major: number; version_minor: number }) => `${d.version_major}.${d.version_minor}`;

/** DD/MM/AAAA in the workspace time zone. */
export const fullDate = (iso: string | number | Date, timeZone: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** RN-022: the excerpt is the task title, cut at 140. */
export const taskTitle = (excerpt: string) => oneLine(excerpt).slice(0, 140).trim();

/** Text that marks the paragraph a task came from: first line of the stored excerpt. */
export const markerKey = (task: { title: string; description: string | null }) =>
  oneLine((task.description || task.title).trim().split("\n")[0]);

const textOf = (n: DocJson): string => n.text ?? n.content?.map(textOf).join("") ?? "";

export const headingsOf = (n: DocJson): { level: number; text: string }[] =>
  n.type === "heading"
    ? textOf(n).trim()
      ? [{ level: Number(n.attrs?.level ?? 1), text: textOf(n).trim() }]
      : []
    : (n.content?.flatMap(headingsOf) ?? []);

/** T-21: `Projeto - Título - vX.Y` (the browser adds .pdf). */
export const pdfName = (project: string, title: string, version: string) =>
  `${project} - ${title} - v${version}`.replace(/[\\/:*?"<>|]+/g, "-");
