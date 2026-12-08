import assert from "node:assert/strict";
import { test } from "node:test";
import { createAutosave, type SaveResult } from "./autosave.ts";
import { EMPTY_DOC, headingsOf, markerKey, pdfName, taskTitle } from "./format.ts";

function setup(results: (SaveResult<{ updated_at: string }> | "offline")[]) {
  const store = new Map<string, string>();
  const bases: string[] = [];
  const saver = createAutosave({
    key: "k",
    initial: { title: "Doc", content: EMPTY_DOC },
    base: "t0",
    delay: 1e6,
    retry: 1e6,
    storage: () => ({
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    }),
    save: async (_draft, base) => {
      bases.push(base);
      const next = results.shift()!;
      if (next === "offline") throw new Error("network");
      return next;
    },
    onState: () => {},
    onSaved: () => {},
  });
  return { saver, store, bases };
}

test("a failed save keeps the typed text until a later save works", async () => {
  const { saver, store, bases } = setup(["offline", { ok: false, error: "x" }, { ok: true, meta: { updated_at: "t1" } }]);
  saver.change({ title: "Novo" });
  for (let i = 0; i < 2; i++) {
    assert.equal(await saver.flush(), false);
    assert.equal(saver.dirty(), true);
    assert.match(store.get("k")!, /Novo/);
  }
  assert.equal(await saver.flush(), true);
  assert.equal(saver.dirty(), false);
  assert.equal(store.has("k"), false);
  assert.deepEqual(bases, ["t0", "t0", "t0"]);
  saver.discard();
});

test("a backup from an earlier visit is restored with its own base", async () => {
  const { saver, store, bases } = setup([{ ok: false, error: "x", conflict: "t9" }]);
  store.set("k", JSON.stringify({ title: "Antigo", content: EMPTY_DOC, base: "old" }));
  assert.equal(saver.restore()?.title, "Antigo");
  assert.equal(await saver.flush(), false);
  assert.deepEqual(bases, ["old"]);
  assert.equal(store.has("k"), true);
  saver.discard();
});

test("document helpers", () => {
  assert.equal(taskTitle(`  a\n b ${"x".repeat(200)}`).length, 140);
  assert.equal(markerKey({ title: "renomeada", description: "linha  um\nlinha dois" }), "linha um");
  assert.deepEqual(
    headingsOf({ type: "doc", content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Pauta" }] }] }),
    [{ level: 2, text: "Pauta" }],
  );
  assert.equal(pdfName("A/B", "T", "1.0"), "A-B - T - v1.0");
});
