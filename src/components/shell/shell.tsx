"use client";

import { codeOf, stripWs } from "@/lib/links";
import {
  CalendarClock, FileText, LayoutGrid, Menu, PanelLeftClose, PanelLeftOpen,
  Plus, Search as SearchIcon, Settings, Sun,
} from "lucide-react";
import Link from "@/components/ws-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { Modal } from "@/components/modal";
import { NewTaskDialog } from "@/components/new-task-dialog";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "./avatar";
import { Toaster } from "@/components/tasks/toast";
import { Search } from "./search";

const NAV = [
  { href: "/inicio", label: "Meu dia", Icon: Sun },
  { href: "/projetos", label: "Projetos", Icon: LayoutGrid },
  { href: "/reunioes", label: "Reuniões", Icon: CalendarClock },
  { href: "/documentos", label: "Documentos", Icon: FileText },
];

type Props = {
  workspace: { id: string; name: string };
  workspaces: { code: string; name: string }[];
  user: { name: string; avatarUrl: string | null };
  projects: { id: string; name: string }[];
};

export function Shell({ workspace, workspaces, user, projects, startCollapsed, children }: Props & {
  startCollapsed: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const [search, setSearch] = useState(false);
  const [help, setHelp] = useState(false);
  const [newTask, setNewTask] = useState(false);
  const [newMenu, setNewMenu] = useState(false);
  const mobile = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement).closest("input, textarea, select, [contenteditable=true]");
      if (document.querySelector("dialog[open]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      } else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key.toLowerCase() === "n") { e.preventDefault(); setNewMenu(true); }
        else if (e.key === "?") { e.preventDefault(); setHelp(true); }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Menus feitos com <details data-menu> fecham com Esc e ao clicar fora.
  useEffect(() => {
    const open = () => [...document.querySelectorAll<HTMLDetailsElement>("details[data-menu][open]")];
    function onPointer(e: PointerEvent) {
      for (const menu of open()) if (!menu.contains(e.target as Node)) menu.open = false;
    }
    function onEscape(e: KeyboardEvent) {
      const menus = e.key === "Escape" ? open() : [];
      if (!menus.length) return;
      // Sem isto o mesmo Esc também fecharia o painel ou modal por baixo.
      e.preventDefault();
      e.stopPropagation();
      for (const menu of menus) {
        if (menu.contains(document.activeElement)) menu.querySelector("summary")?.focus();
        menu.open = false;
      }
    }
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onEscape, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onEscape, true);
    };
  }, []);

  function toggle() {
    document.cookie = `sidebar=${collapsed ? "open" : "collapsed"}; path=/; max-age=31536000; samesite=lax`;
    setCollapsed(!collapsed);
  }

  return (
    <div className="flex min-h-dvh">
      <aside className={`sticky top-0 hidden h-dvh w-16 shrink-0 flex-col bg-night text-night-text on-night md:flex print:hidden ${collapsed ? "" : "lg:w-60"}`}>
        <Sidebar workspace={workspace} workspaces={workspaces} user={user} projects={projects} labels={collapsed ? "sr-only" : "sr-only lg:not-sr-only"} />
        <button type="button" onClick={toggle} className="btn m-3 !hidden hover:bg-white/10 hover:text-white lg:!inline-flex"
          aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}>
          {collapsed ? <PanelLeftOpen size={16} aria-hidden /> : <PanelLeftClose size={16} aria-hidden />}
        </button>
      </aside>

      <dialog ref={mobile} aria-label="Menu" className="m-0 h-dvh max-h-dvh w-64 bg-night text-night-text on-night shadow-float backdrop:bg-night/50"
        onClick={(e) => { if (e.target === mobile.current || (e.target as HTMLElement).closest("a")) mobile.current?.close(); }}>
        <div className="flex h-full flex-col">
          <Sidebar workspace={workspace} workspaces={workspaces} user={user} projects={projects} labels="" />
          <button type="button" className="btn m-3 hover:bg-white/10" onClick={() => mobile.current?.close()}>Fechar menu</button>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-surface px-3 md:px-8 print:hidden">
          <button type="button" className="btn-ghost !px-2 md:!hidden" aria-label="Abrir menu" onClick={() => mobile.current?.showModal()}>
            <Menu size={20} aria-hidden />
          </button>
          <Breadcrumb projects={projects} />
          <button type="button" className="btn-secondary ml-auto !px-3" onClick={() => setSearch(true)} aria-keyshortcuts="Control+K">
            <SearchIcon size={16} aria-hidden />
            <span className="sr-only sm:not-sr-only">Buscar</span>
            <kbd className="hidden text-xs font-normal text-subtle lg:inline">Ctrl+K</kbd>
          </button>
          <NewMenu open={newMenu} setOpen={setNewMenu} onTask={() => setNewTask(true)} />
          <Link href="/configuracoes/perfil" aria-label={`Meu perfil: ${user.name}`} className="rounded-full">
            <Avatar name={user.name} url={user.avatarUrl} />
          </Link>
        </header>
        <main className="mx-auto w-full max-w-[1200px] p-4 md:px-8 md:py-10">{children}</main>
      </div>

      <Toaster />
      <Search open={search} onClose={() => setSearch(false)} workspaceId={workspace.id} />
      <NewTaskDialog open={newTask} onClose={() => setNewTask(false)} />
      <Modal open={help} onClose={() => setHelp(false)} title="Atalhos do teclado">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          {[["N", "Novo"], ["Ctrl+K", "Busca rápida"], ["Esc", "Fecha painel ou modal"], ["?", "Mostra os atalhos"]].map(([key, text]) => (
            <div key={key} className="contents"><dt><kbd className="badge bg-surface-alt">{key}</kbd></dt><dd>{text}</dd></div>
          ))}
        </dl>
        <div className="mt-4 flex justify-end"><button type="button" className="btn-secondary" onClick={() => setHelp(false)}>Fechar</button></div>
      </Modal>
    </div>
  );
}

function Sidebar({ workspace, workspaces, user, projects, labels }: Props & { labels: string }) {
  const full = usePathname();
  const current = codeOf(full);
  const path = stripWs(full);
  const link = (href: string) => {
    const active = path === href || path.startsWith(href + "/");
    return {
      href,
      "aria-current": active ? ("page" as const) : undefined,
      className: `flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${active ? "bg-white/12 font-semibold text-white [&>:first-child]:text-accent" : "hover:bg-white/8 hover:text-white"}`,
    };
  };
  return (
    <nav aria-label="Principal" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3 [scrollbar-color:#2c4661_transparent]">
      <Link href="/inicio" className="mb-6 flex items-center gap-2.5 px-1.5 py-1 text-white" title={workspace.name}>
        <Logo />
        <span className={`min-w-0 ${labels}`}>
          <span className="block font-title text-lg leading-5 font-semibold">Harpis</span>
          <span className="block truncate text-xs leading-4 text-night-text">{workspace.name}</span>
        </span>
      </Link>
      {NAV.map(({ href, label, Icon }) => (
        <Link key={href} {...link(href)} title={label}>
          <Icon size={20} strokeWidth={1.5} aria-hidden className="shrink-0" />
          <span className={labels}>{label}</span>
        </Link>
      ))}
      {projects.length > 0 && (
        <>
          <h2 className={`mt-6 mb-1 px-3 font-sans text-[13px] font-semibold text-night-text ${labels}`}>Projetos recentes</h2>
          {projects.map((p) => (
            <Link key={p.id} {...link(`/projetos/${p.id}`)} title={p.name}>
              <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs font-semibold">{p.name[0].toUpperCase()}</span>
              <span className={`min-w-0 flex-1 ${labels}`}><span className="block truncate">{p.name}</span></span>
            </Link>
          ))}
        </>
      )}
      {workspaces.length > 1 && (
        <>
          <h2 className={`mt-6 mb-1 px-3 font-sans text-[13px] font-semibold text-night-text ${labels}`}>Suas empresas</h2>
          {workspaces.map((w) => (
            <Link key={w.code} href={`/e/${w.code}/inicio`} title={w.name} aria-current={w.code === current ? "true" : undefined}
              className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/8 hover:text-white aria-current:font-semibold aria-current:text-white">
              <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">{w.name[0].toUpperCase()}</span>
              <span className={`min-w-0 flex-1 ${labels}`}><span className="block truncate">{w.name}</span></span>
            </Link>
          ))}
        </>
      )}
      <div className="mt-auto flex flex-col gap-1 pt-4">
        <Link {...link("/configuracoes")} title="Configurações">
          <Settings size={20} strokeWidth={1.5} aria-hidden className="shrink-0" />
          <span className={labels}>Configurações</span>
        </Link>
        <Link href="/configuracoes/perfil" className="mt-2 flex md:hidden items-center gap-2 rounded-lg border-t border-white/10 px-2 pt-3 pb-2 text-white hover:bg-white/8" title={user.name}>
          <Avatar name={user.name} url={user.avatarUrl} size={24} />
          <span className={`min-w-0 flex-1 ${labels}`}><span className="block truncate">{user.name}</span></span>
        </Link>
      </div>
    </nav>
  );
}

function NewMenu({ open, setOpen, onTask }: { open: boolean; setOpen: (v: boolean) => void; onTask: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const item = "block w-full cursor-pointer rounded-md px-3 py-2 text-left hover:bg-surface-alt";
  const close = () => setOpen(false);
  return (
    <div
      className="relative"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}
      onKeyDown={(e) => { if (e.key === "Escape" && open) { close(); button.current?.focus(); } }}
    >
      <button ref={button} type="button" className="btn-primary !px-3" aria-expanded={open} aria-keyshortcuts="N" onClick={() => setOpen(!open)}>
        <Plus size={16} aria-hidden /> Novo
      </button>
      {open && (
        <div className="card absolute right-0 mt-2 w-48 p-1.5 shadow-float">
          <button type="button" autoFocus className={item} onClick={() => { close(); onTask(); }}>Tarefa</button>
          <Link href="/reunioes?novo=1" className={item} onClick={close}>Reunião</Link>
          <Link href="/documentos?novo=1" className={item} onClick={close}>Documento</Link>
          <Link href="/projetos?novo=1" className={item} onClick={close}>Projeto</Link>
        </div>
      )}
    </div>
  );
}

const LABELS: Record<string, string> = {
  inicio: "Meu dia", projetos: "Projetos", reunioes: "Reuniões", documentos: "Documentos",
  configuracoes: "Configurações", quadro: "Quadro", workspace: "Workspace", membros: "Membros",
  modelos: "Modelos", perfil: "Meu perfil", lixeira: "Lixeira",
};
const NAMED: Record<string, [table: string, column: string]> = {
  projetos: ["projects", "name"], reunioes: ["meetings", "title"],
  documentos: ["documents", "title"], modelos: ["templates", "name"],
};

function Breadcrumb({ projects }: { projects: Props["projects"] }) {
  const parts = stripWs(usePathname()).split("/").filter(Boolean);
  const [names, setNames] = useState<Record<string, string>>({});
  const at = parts.findIndex((p, i) => i > 0 && !LABELS[p] && NAMED[parts[i - 1]]);
  const id = at > 0 ? parts[at] : null;
  const kind = at > 0 ? parts[at - 1] : null;

  useEffect(() => {
    if (!id || !kind) return;
    const [table, column] = NAMED[kind];
    createClient().from(table).select(column).eq("id", id).maybeSingle().then(({ data }) => {
      const name = (data as Record<string, string> | null)?.[column];
      if (name) setNames((n) => ({ ...n, [id]: name }));
    });
  }, [id, kind]);

  return (
    <nav aria-label="Você está em" className="min-w-0">
      <ol className="flex items-center gap-2 overflow-hidden text-muted">
        {parts.map((part, i) => {
          const label = LABELS[part] ?? names[part] ?? projects.find((p) => p.id === part)?.name ?? "…";
          const last = i === parts.length - 1;
          return (
            <li key={part} className={`min-w-0 items-center gap-2 ${last ? "flex" : "hidden sm:flex"}`}>
              {i > 0 && <span aria-hidden className="hidden sm:inline">/</span>}
              {last
                ? <span aria-current="page" className="truncate font-semibold text-text">{label}</span>
                : <Link href={"/" + parts.slice(0, i + 1).join("/")} className="truncate hover:underline">{label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
