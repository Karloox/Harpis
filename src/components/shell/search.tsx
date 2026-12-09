"use client";

import { useRouter } from "@/components/ws-link";
import { useEffect, useState } from "react";
import { Modal } from "@/components/modal";
import { createClient } from "@/lib/supabase/client";

type Hit = { group: string; id: string; label: string; href: string };

async function search(workspaceId: string, term: string): Promise<Hit[]> {
  const supabase = createClient();
  const like = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  const children = (table: "meetings" | "tasks" | "documents") =>
    supabase.from(table).select("id, title, project_id, projects!inner(deleted_at)")
      .eq("workspace_id", workspaceId).is("deleted_at", null).is("projects.deleted_at", null)
      .ilike("title", like).order("updated_at", { ascending: false }).limit(5);
  const [p, m, t, d] = await Promise.all([
    supabase.from("projects").select("id, name").eq("workspace_id", workspaceId).is("deleted_at", null)
      .ilike("name", like).order("updated_at", { ascending: false }).limit(5),
    children("meetings"), children("tasks"), children("documents"),
  ]);
  const failed = [p, m, t, d].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  return [
    ...p.data!.map((x) => ({ group: "Projetos", id: x.id, label: x.name, href: `/projetos/${x.id}` })),
    ...m.data!.map((x) => ({ group: "Reuniões", id: x.id, label: x.title, href: `/reunioes/${x.id}` })),
    ...t.data!.map((x) => ({ group: "Tarefas", id: x.id, label: x.title, href: `/projetos/${x.project_id}/quadro?tarefa=${x.id}` })),
    ...d.data!.map((x) => ({ group: "Documentos", id: x.id, label: x.title, href: `/documentos/${x.id}` })),
  ];
}

/** T-27. */
export function Search({ open, onClose, workspaceId }: { open: boolean; onClose: () => void; workspaceId: string }) {
  return (
    <Modal open={open} onClose={onClose} title="Busca rápida">
      <SearchBody workspaceId={workspaceId} onClose={onClose} />
    </Modal>
  );
}

function SearchBody({ workspaceId, onClose }: { workspaceId: string; onClose: () => void }) {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [result, setResult] = useState<{ term: string; hits: Hit[]; error?: string }>({ term: "", hits: [] });
  const [active, setActive] = useState(0);

  useEffect(() => {
    const q = term.trim();
    if (!q) return;
    let stale = false;
    const timer = setTimeout(() => {
      search(workspaceId, q).then(
        (hits) => { if (!stale) { setResult({ term: q, hits }); setActive(0); } },
        (e: Error) => { if (!stale) setResult({ term: q, hits: [], error: e.message }); },
      );
    }, 200);
    return () => { stale = true; clearTimeout(timer); };
  }, [term, workspaceId]);

  const hits = term.trim() ? result.hits : [];
  const go = (hit: Hit) => { onClose(); router.push(hit.href); };

  return (
    <>
      <label className="label" htmlFor="busca">Buscar por título</label>
      <input
        id="busca" className="input" autoFocus autoComplete="off" value={term}
        role="combobox" aria-expanded={hits.length > 0} aria-controls="busca-resultados"
        aria-activedescendant={hits[active] ? `hit-${hits[active].id}` : undefined}
        onChange={(e) => setTerm(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((a) => (a + step + hits.length) % (hits.length || 1));
          } else if (e.key === "Enter" && hits[active]) {
            e.preventDefault();
            go(hits[active]);
          }
        }}
      />
      <ul id="busca-resultados" role="listbox" aria-label="Resultados" className="mt-3 max-h-80 overflow-y-auto">
        {hits.map((hit, i) => (
          <li key={hit.id} role="presentation">
            {hits[i - 1]?.group !== hit.group && <div className="px-2 pt-2 text-xs font-semibold text-subtle">{hit.group}</div>}
            <div
              id={`hit-${hit.id}`} role="option" aria-selected={i === active}
              ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              className={`cursor-pointer truncate rounded-md px-2 py-1 ${i === active ? "bg-primary-soft text-primary" : ""}`}
              onMouseMove={() => setActive(i)} onClick={() => go(hit)}
            >
              {hit.label}
            </div>
          </li>
        ))}
      </ul>
      <p role="status" className="text-subtle">
        {result.error && <span className="text-danger">{result.error}</span>}
        {!result.error && term.trim() && result.term === term.trim() && !hits.length && "Nada encontrado."}
      </p>
    </>
  );
}
