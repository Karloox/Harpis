import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

// Moving between sibling screens only shows a placeholder declared next to the destination page:
// a loading.tsx higher up is already on screen. Without it Next reports a blocked navigation.
test("toda tela do app tem o próprio loading.tsx", () => {
  const missing = [join("src", "app", "(app)"), join("src", "app", "p")].flatMap((root) =>
    readdirSync(root, { recursive: true })
      .filter((file) => file.endsWith("page.tsx"))
      .map((file) => dirname(join(root, file)))
      .filter((folder) => !existsSync(join(folder, "loading.tsx"))));
  assert.deepEqual(missing, []);
});
