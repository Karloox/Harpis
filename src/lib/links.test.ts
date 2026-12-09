import { test } from "node:test";
import assert from "node:assert/strict";
import { codeOf, inviteToken, stripWs, wsPath } from "./links.ts";

test("wsPath prefixes only app paths", () => {
  assert.equal(wsPath("abc", "/inicio"), "/e/abc/inicio");
  assert.equal(wsPath("abc", "/reunioes?novo=1"), "/e/abc/reunioes?novo=1");
  for (const other of ["/entrar", "/convite/x", "?tarefa=1", "/e/zzz/inicio", "/inicios", "https://x.com/inicio"])
    assert.equal(wsPath("abc", other), other);
  assert.equal(wsPath(undefined, "/inicio"), "/inicio");
  assert.equal(codeOf("/e/abc/projetos/1"), "abc");
  assert.equal(stripWs("/e/abc/projetos/1"), "/projetos/1");
});

test("inviteToken accepts a pasted link or the bare code", () => {
  const token = "a".repeat(43);
  assert.equal(inviteToken(` https://harpis.app/convite/${token}?x=1 `), token);
  assert.equal(inviteToken(token), token);
  assert.equal(inviteToken("0d4c8a8e-1111-4222-8333-444455556666"), "0d4c8a8e-1111-4222-8333-444455556666");
  for (const bad of ["", "curto", "https://evil.example/entrar", "a".repeat(80), `${token}/../x`]) assert.equal(inviteToken(bad), null);
});
