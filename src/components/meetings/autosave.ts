import { saveMinutes } from "@/app/(app)/e/[codigo]/reunioes/actions";
import { opKey, problem, type Op } from "./lib";

export type SaveState = { saving: boolean; unsaved: number; errors: Record<string, string>; savedAt: Date | null };

const ORDER = { title: 0, agenda: 1, decision: 2, step: 3 }; // decisions before the steps that point at them

/**
 * Autosave queue (T-15, 800 ms). A change stays here, and in localStorage, until the server
 * confirms it, so a failed save or a reload never loses typed text.
 * Use with useSyncExternalStore.
 */
export function createAutosave(meetingId: string, storageKey: string, savedIds: string[]) {
  const pending = new Map<string, Op>();
  const saved = new Set(savedIds); // rows that exist on the server
  const listeners = new Set<() => void>();
  const initial: SaveState = { saving: false, unsaved: 0, errors: {}, savedAt: null };
  let state = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain = Promise.resolve();
  let focused: string | null = null;
  let onFocus: ((key: string | null) => void) | null = null;

  function emit(change: Partial<SaveState> = {}) {
    state = { ...state, ...change, unsaved: pending.size };
    try {
      if (pending.size) localStorage.setItem(storageKey, JSON.stringify([...pending.values()]));
      else localStorage.removeItem(storageKey);
    } catch {
      // Storage full or blocked: the text is still on screen and in the queue.
    }
    listeners.forEach((l) => l());
  }

  function without(key: string) {
    const errors = { ...state.errors };
    delete errors[key];
    return errors;
  }

  async function run() {
    const keys = [...pending.keys()].sort((a, b) => ORDER[pending.get(a)!.kind] - ORDER[pending.get(b)!.kind]);
    for (const key of keys) {
      const op = pending.get(key);
      if (!op) continue;
      let error: string | null | undefined = problem(op);
      if (!error) {
        emit({ saving: true });
        try {
          const payload: Op = op.kind === "agenda" ? { kind: "agenda", value: op.value.filter((t) => t.text.trim()) } : op;
          ({ error } = await saveMinutes(meetingId, payload));
        } catch {
          error = "Sem conexão com o servidor. O texto está guardado neste navegador.";
        }
      }
      if (error) {
        emit({ saving: false, errors: { ...state.errors, [key]: error } });
        continue;
      }
      if ("row" in op) saved.add(op.row.id);
      if (pending.get(key) === op) pending.delete(key); // unchanged while saving
      emit({ saving: false, errors: without(key), savedAt: new Date() });
    }
  }

  function flush() {
    clearTimeout(timer);
    chain = chain.then(run);
    return chain;
  }

  return {
    flush,
    queue(op: Op) {
      pending.set(opKey(op), op);
      emit();
      clearTimeout(timer);
      timer = setTimeout(flush, 800);
    },
    drop(key: string) {
      pending.delete(key);
      emit({ errors: without(key) });
    },
    dropAll() {
      pending.clear();
      emit({ errors: {} });
    },
    /** Changes left over from a previous visit. */
    restore(): Op[] {
      try {
        const ops: Op[] = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        for (const op of ops) if (!pending.has(opKey(op))) pending.set(opKey(op), op);
        emit();
      } catch {
        // Unreadable backup: nothing to restore.
      }
      return [...pending.values()];
    },
    has: (key: string) => pending.has(key),
    size: () => pending.size,
    isSaved: (id: string) => saved.has(id),
    markSaved: (id: string) => void saved.add(id),
    /** Remote changes must not overwrite what is being typed here. */
    isBusy: (key: string) => pending.has(key) || focused === key,
    focus(key: string | null) {
      focused = key;
      onFocus?.(key);
    },
    focused: () => focused,
    watchFocus(fn: ((key: string | null) => void) | null) {
      onFocus = fn;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    snapshot: () => state,
    serverSnapshot: () => initial,
  };
}
