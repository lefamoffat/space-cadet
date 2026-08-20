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
