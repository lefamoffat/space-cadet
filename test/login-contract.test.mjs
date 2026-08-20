import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("login page signs in and signs up with email and password", () => {
  const src = readFileSync(join(root, "src/routes/login.tsx"), "utf8");
  assert.match(src, /type="email"/);
  assert.match(src, /type="password"/);
  assert.match(src, /authClient\.signIn\.email/);
  assert.match(src, /authClient\.signUp\.email/);
  assert.equal(src.includes("GROK_PROVIDERS"), false);
});

test("email/password auth is enabled", () => {
  const src = readFileSync(join(root, "src/lib/auth/email-password.ts"), "utf8");
  assert.match(src, /export const emailAndPasswordEnabled = true/);
});
