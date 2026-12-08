import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeRows, missing, nextMonday, upcomingGroup, wallClock, zonedToUtc } from "./lib.ts";

test("workspace time round-trips, including DST", () => {
  assert.equal(zonedToUtc("2026-12-07T09:00", "America/Sao_Paulo"), "2026-12-07T12:00:00.000Z");
  assert.equal(wallClock("2026-12-07T12:00:00Z", "America/Sao_Paulo"), "2026-12-07T09:00");
  assert.equal(zonedToUtc("2026-07-01T09:00", "Europe/Lisbon"), "2026-07-01T08:00:00.000Z");
});

test("list groups and date shortcuts", () => {
  // 2026-12-07 is a Monday
  assert.equal(upcomingGroup("2026-12-07", "2026-12-07"), "Hoje");
  assert.equal(upcomingGroup("2026-12-13", "2026-12-07"), "Esta semana");
  assert.equal(upcomingGroup("2026-12-14", "2026-12-07"), "Próximas");
  assert.equal(upcomingGroup("2026-12-14", "2026-12-13"), "Próximas");
  assert.equal(nextMonday("2026-12-07"), "2026-12-14");
  assert.equal(nextMonday("2026-12-13"), "2026-12-14");
});

test("unsaved local rows survive a server refresh", () => {
  const server = [{ id: "a", position: 0, text: "server" }, { id: "b", position: 1, text: "server" }];
  const local = [{ id: "a", position: 0, text: "typed" }, { id: "c", position: 2, text: "new" }, { id: "d", position: 3, text: "deleted remotely" }];
  const merged = mergeRows(server, local, (id) => id === "a" || id === "c");
  assert.deepEqual(merged.map((r) => r.text), ["typed", "server", "new"]);
});

test("RN-010: what is missing", () => {
  assert.equal(missing({ text: "ab", assignee_id: "u", due_date: "2026-12-08" }), "text");
  assert.equal(missing({ text: "abc", assignee_id: null, due_date: null }), "assignee");
  assert.equal(missing({ text: "abc", assignee_id: "u", due_date: null }), "due");
  assert.equal(missing({ text: "abc", assignee_id: "u", due_date: "2026-12-08" }), null);
});
