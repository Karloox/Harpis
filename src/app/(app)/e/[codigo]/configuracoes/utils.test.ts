import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastOnWhite, countSections, daysLeft } from "./utils.ts";

test("contrast against white", () => {
  assert.equal(Math.round(contrastOnWhite("#000000")), 21);
  assert.ok(contrastOnWhite("#1F4E79") >= 4.5);
  assert.ok(contrastOnWhite("#FFD700") < 4.5);
});

test("template sections", () => {
  assert.equal(countSections({ content: [{ type: "heading" }, { type: "paragraph" }] }), 1);
  assert.equal(countSections({}), 0);
});

test("RN-026 trash window", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  assert.equal(daysLeft("2026-12-07T12:00:00Z", now), 30);
  assert.equal(daysLeft("2026-11-07T12:00:00Z", now), 0);
});
