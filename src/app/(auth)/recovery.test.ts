import assert from "node:assert/strict";
import { test } from "node:test";
import { signRecovery, verifyRecovery } from "./recovery.ts";

test("only a cookie signed by the server, for that user and in time, is accepted", () => {
  process.env.RECOVERY_SECRET = "test-only-secret";
  const value = signRecovery("ana", 1_000);
  assert.ok(verifyRecovery(value, "ana", 2_000));
  assert.ok(!verifyRecovery("ana", "ana", 2_000));
  assert.ok(!verifyRecovery(value, "bia", 2_000));
  assert.ok(!verifyRecovery(value, "ana", 10_000_000));
  assert.ok(!verifyRecovery(`99999999.${value.split(".")[1]}`, "ana", 2_000));
  delete process.env.RECOVERY_SECRET;
  assert.ok(!verifyRecovery(value, "ana", 2_000));
});
