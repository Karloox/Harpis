import type { DocJson } from "./format.ts";

export type Draft = { title: string; content: DocJson };
export type SaveState = { state: "saved" | "pending" | "saving" | "error"; error?: string; conflict?: string };
export type SaveResult<M> = { ok: true; meta: M } | { ok: false; error: string; conflict?: string };

/**
 * Debounced, serialised autosave. Typed text is mirrored to storage until the
 * server confirms it, so a failed save, a crash or a closed tab loses nothing.
 */
export function createAutosave<M extends { updated_at: string }>(options: {
  key: string;
  initial: Draft;
  base: string;
  save: (draft: Draft, base: string) => Promise<SaveResult<M>>;
  onState: (state: SaveState) => void;
  onSaved: (meta: M) => void;
  storage?: () => Pick<Storage, "getItem" | "setItem" | "removeItem">;
  delay?: number;
  retry?: number;
}) {
  const { key, save, onState, onSaved, delay = 1000, retry = 5000 } = options;
  const storage = options.storage ?? (() => localStorage);
  let draft = options.initial;
  let base = options.base;
  let rev = 0;
  let saved = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve(true);

  // Storage can be full or blocked; saving to the server must go on.
  const backup = () => {
    try { storage().setItem(key, JSON.stringify({ ...draft, base })); } catch {}
  };
  const clearBackup = () => {
    try { storage().removeItem(key); } catch {}
  };
  const schedule = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(flush, ms);
  };

  async function run() {
    while (saved < rev) {
      const sending = rev;
      onState({ state: "saving" });
      let result: SaveResult<M>;
      try {
        result = await save(draft, base);
      } catch {
        result = { ok: false, error: "Sem conexão. Seu texto está guardado neste navegador." };
      }
      if (!result.ok) {
        onState({ state: "error", error: result.error, conflict: result.conflict });
        if (!result.conflict) schedule(retry);
        return false;
      }
      saved = sending;
      base = result.meta.updated_at;
      if (saved === rev) clearBackup();
      else backup();
      onSaved(result.meta);
    }
    onState({ state: "saved" });
    return true;
  }

  function flush() {
    clearTimeout(timer);
    queue = queue.then(run, run);
    return queue;
  }

  function change(patch: Partial<Draft>) {
    draft = { ...draft, ...patch };
    rev++;
    backup();
    onState({ state: "pending" });
    schedule(delay);
  }

  return {
    change,
    flush,
    dirty: () => saved < rev,
    /** Unsaved text left by an earlier visit. The caller shows it; it is then saved. */
    restore(): Draft | null {
      if (saved < rev) return draft;
      try {
        const found = JSON.parse(storage().getItem(key) ?? "null");
        if (!found?.content) return null;
        base = found.base; // an older base surfaces as a conflict instead of overwriting
        change({ title: found.title, content: found.content });
        return draft;
      } catch {
        return null;
      }
    },
    /** Another write of ours (publish, move) changed the row. */
    rebase(updatedAt: string) {
      base = updatedAt;
    },
    discard() {
      clearTimeout(timer);
      saved = rev;
      clearBackup();
    },
  };
}
