import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "./safe-next.ts";

test("keeps internal paths", () => {
  assert.equal(safeNext("/convite/abc"), "/convite/abc");
  assert.equal(safeNext("/projetos?novo=1"), "/projetos?novo=1");
});

test("rejects anything that leaves the site", () => {
  for (const bad of [
    undefined, null, ["/a"], "", "inicio", "https://evil.com", "//evil.com",
    "/\\evil.com", "/\t/evil.com", "/..//evil.com", "/%2e%2e//evil.com", "javascript:alert(1)",
  ]) assert.equal(safeNext(bad), "/inicio", String(bad));
});
