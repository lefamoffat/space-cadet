import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("UI primitives are Base UI, not Radix", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(String(pkg.dependencies?.["@base-ui/react"] ?? ""), /./);
  assert.equal(pkg.dependencies?.["radix-ui"] == null, true);
  const deps = JSON.stringify(pkg.dependencies ?? {});
  assert.equal(deps.includes("@radix-ui/"), false);

  const button = readFileSync(join(root, "src/components/ui/button.tsx"), "utf8");
  assert.match(button, /@base-ui\/react\/button/);
});

test("focus rings are inset so overflow parents cannot crop them", () => {
  const utils = readFileSync(join(root, "src/lib/utils.ts"), "utf8");
  assert.match(utils, /ring-inset/);
  assert.match(utils, /ring-fg/);

  for (const file of [
    "src/components/ui/button.tsx",
    "src/components/ui/input.tsx",
    "src/components/ui/toggle.tsx",
    "src/components/ui/menu.tsx",
  ]) {
    const src = readFileSync(join(root, file), "utf8");
    assert.match(src, /focusRing/);
  }

  const button = readFileSync(join(root, "src/components/ui/button.tsx"), "utf8");
  assert.equal(button.includes("transition-all"), false);

  const css = readFileSync(join(root, "src/styles.css"), "utf8");
  assert.match(css, /outline-offset:\s*-2px/);
});
