import assert from "node:assert/strict";
import { test } from "node:test";
import { column, move, placeAt, type Task } from "./tasks.ts";

const task = (id: string, position: number, status: Task["status"] = "todo"): Task => ({
  id, position, status, title: id, assignee_id: null, due_date: null, origin_type: "manual",
  origin_id: null, completed_at: null, created_at: id,
});
const order = (tasks: Task[], status: Task["status"] = "todo") => column(tasks, status).map((t) => t.id).join("");

test("only the moved card is rewritten when there is room", () => {
  assert.deepEqual(placeAt([{ id: "a", position: 1 }, { id: "b", position: 2 }], "c", 1), [{ id: "c", position: 1.5 }]);
});

test("reorder inside a column and move across columns", () => {
  const tasks = [task("a", 1), task("b", 2), task("c", 3), task("d", 5, "done")];
  assert.equal(order(move(tasks, "c", "todo", 0)), "cab");
  assert.equal(order(move(tasks, "a", "todo", 9)), "bca");
  const moved = move(tasks, "a", "done", 0);
  assert.equal(order(moved, "done"), "ad");
  assert.equal(order(moved), "bc");
});

test("tied positions (tasks created from a meeting) are renumbered", () => {
  const tasks = [task("a", 0), task("b", 0), task("c", 0)];
  assert.equal(order(move(tasks, "c", "todo", 1)), "acb");
});
