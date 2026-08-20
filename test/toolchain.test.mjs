import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("package.json pins pnpm 11, Node 24, and TypeScript 7", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(String(pkg.packageManager ?? ""), /^pnpm@11\./);
  assert.equal(pkg.engines?.node, ">=24 <25");
  assert.equal(pkg.engines?.pnpm, ">=11 <12");
  assert.match(String(pkg.devDependencies?.["@typescript/native"] ?? ""), /typescript@\^?7/);
  const tscVersion = execFileSync("pnpm", ["exec", "tsc", "--version"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.match(tscVersion, /^Version 7\./);
});

test("Biome is the formatter and linter", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(String(pkg.devDependencies?.["@biomejs/biome"] ?? ""), /./);
  assert.match(String(pkg.scripts?.format ?? ""), /biome check --write/);
  assert.match(String(pkg.scripts?.lint ?? ""), /biome check/);
  assert.equal(String(pkg.scripts?.lint ?? "").includes("biome lint"), false);
  assert.equal(existsSync(join(root, "biome.json")), true);

  const biome = JSON.parse(readFileSync(join(root, "biome.json"), "utf8"));
  assert.equal(biome.assist?.actions?.source?.organizeImports, "on");
});

test("test script runs every *.test.mjs, not a hardcoded list", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const script = String(pkg.scripts?.test ?? "");
  assert.match(script, /node --test/);
  assert.match(script, /test\/\*\*\/\*\.test\.mjs/);
  assert.equal(script.includes("login-contract.test.mjs"), false);
});

test("CI runs lint, test, and typecheck", () => {
  const workflow = join(root, ".github/workflows/ci.yml");
  assert.equal(existsSync(workflow), true);
  const yml = readFileSync(workflow, "utf8");
  assert.match(yml, /pnpm lint/);
  assert.match(yml, /pnpm test/);
  assert.match(yml, /pnpm typecheck/);
});

test("pre-commit runs biome check on staged files", () => {
  const hook = join(root, ".githooks/pre-commit");
  assert.equal(existsSync(hook), true);
  assert.match(readFileSync(hook, "utf8"), /biome check --staged/);
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(String(pkg.scripts?.prepare ?? ""), /core\.hooksPath/);
});

test("VS Code formats CSS and JSON with Biome", () => {
  const settings = JSON.parse(readFileSync(join(root, ".vscode/settings.json"), "utf8"));
  assert.equal(settings["[css]"]?.["editor.defaultFormatter"], "biomejs.biome");
  assert.equal(settings["[json]"]?.["editor.defaultFormatter"], "biomejs.biome");
  assert.equal(settings["[jsonc]"]?.["editor.defaultFormatter"], "biomejs.biome");
  assert.equal(JSON.stringify(settings).includes("kabu"), false);
});
