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
