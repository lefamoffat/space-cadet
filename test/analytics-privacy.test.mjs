import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("the app depends on Vercel Web Analytics", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(String(pkg.dependencies?.["@vercel/analytics"] ?? ""), /./);
});

test("root layout sends page views through PII redaction", () => {
  const src = readFileSync(join(root, "src/routes/__root.tsx"), "utf8");
  assert.match(src, /from "@vercel\/analytics\/react"/);
  assert.match(src, /from "@\/lib\/analytics"/);
  assert.match(src, /<Analytics\b/);
  assert.match(src, /beforeSend=\{redactAnalyticsEvent\}/);
});

test("redactAnalyticsEvent keeps academy paths and strips identity from the URL", async () => {
  const { redactAnalyticsEvent } = await import(
    pathToFileURL(join(root, "src/lib/analytics.ts")).href
  );

  const login = redactAnalyticsEvent({
    type: "pageview",
    url: "https://starcadet.example/login?email=kid%40family.com&token=abc#access_token=xyz",
  });
  assert.deepEqual(login, {
    type: "pageview",
    url: "https://starcadet.example/login",
  });

  const home = redactAnalyticsEvent({
    type: "pageview",
    url: "https://starcadet.example/?cadet=Sam&userId=user_123",
  });
  assert.deepEqual(home, {
    type: "pageview",
    url: "https://starcadet.example/",
  });

  const userinfo = redactAnalyticsEvent({
    type: "pageview",
    url: "https://adult:secret@starcadet.example/login",
  });
  assert.equal(userinfo?.url, "https://starcadet.example/login");
});

test("redactAnalyticsEvent drops auth API routes and emails in the path", async () => {
  const { redactAnalyticsEvent } = await import(
    pathToFileURL(join(root, "src/lib/analytics.ts")).href
  );

  assert.equal(
    redactAnalyticsEvent({
      type: "pageview",
      url: "https://starcadet.example/api/auth/callback?code=oauth_code",
    }),
    null,
  );
  assert.equal(
    redactAnalyticsEvent({
      type: "pageview",
      url: "https://starcadet.example/cadet/jane@family.com",
    }),
    null,
  );
  assert.equal(
    redactAnalyticsEvent({
      type: "pageview",
      url: "not a url",
    }),
    null,
  );
});

test("starting a run tracks an anonymous play event", () => {
  const src = readFileSync(join(root, "src/store/app.ts"), "utf8");
  assert.match(src, /from "@\/lib\/analytics"/);
  assert.match(src, /trackPlay\(/);
  for (const name of ["startMission", "startFree", "startSpeed", "startPractice", "startFlash"]) {
    assert.match(src, new RegExp(`${name}:[\\s\\S]{0,500}trackPlay\\(`));
  }
});

test("play events send mode and arcade game, never identity", async () => {
  const types = readFileSync(join(root, "src/game/types.ts"), "utf8");
  assert.match(types, /Flash = "flash"/);

  const { AnalyticsEvent, playEventProperties } = await import(
    pathToFileURL(join(root, "src/lib/analytics.ts")).href
  );
  assert.equal(AnalyticsEvent.Play, "play");

  const arcade = playEventProperties({ mode: "free", game: "hopper" });
  assert.deepEqual(arcade, { mode: "free", game: "hopper" });
  assert.deepEqual(Object.keys(arcade).sort(), ["game", "mode"]);

  const flash = playEventProperties({ mode: "flash", game: "alley" });
  assert.deepEqual(flash, { mode: "flash" });
  assert.equal("game" in flash, false);

  const blob = JSON.stringify({ arcade, flash });
  assert.equal(blob.includes("@"), false);
  assert.equal(/user|email|name|cadet/i.test(blob), false);
});
