import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const serverEntry = join(root, ".vercel/output/functions/__server.func/index.mjs");

test("Vercel server function loads without a missing ssr_exports binding", {
  timeout: 180_000,
}, async () => {
  execFileSync("pnpm", ["exec", "vite", "build"], {
    cwd: root,
    stdio: "pipe",
    timeout: 180_000,
  });
  assert.equal(existsSync(serverEntry), true, "vite build must emit the Vercel server function");

  try {
    await import(pathToFileURL(serverEntry).href);
  } catch (err) {
    if (err instanceof SyntaxError) throw err;
  }
});
