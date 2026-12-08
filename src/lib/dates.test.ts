import assert from "node:assert/strict";
import { test } from "node:test";
import { dueState, relativeDay, today } from "./dates.ts";

test("today uses the workspace time zone", () => {
  assert.equal(today("America/Sao_Paulo", new Date("2026-12-08T01:00:00Z")), "2026-12-07");
});

test("RN-015 overdue and due today", () => {
  assert.equal(dueState("2026-12-06", "todo", "2026-12-07"), "overdue");
  assert.equal(dueState("2026-12-07", "doing", "2026-12-07"), "today");
  assert.equal(dueState("2026-12-06", "done", "2026-12-07"), null);
  assert.equal(dueState(null, "todo", "2026-12-07"), null);
});

test("relative days", () => {
  assert.equal(relativeDay("2026-12-10", "2026-12-07"), "em 3 dias");
  assert.equal(relativeDay("2026-12-30", "2026-12-07"), "30/12");
});
