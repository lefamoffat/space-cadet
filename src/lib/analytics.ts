import { type BeforeSendEvent, track } from "@vercel/analytics";
import type { GameId, PlayMode, RunConfig } from "@/game/types";

const EMAIL_IN_PATH = /[^\s/@]+@[^\s/@]+\.[^\s/@]+/;

export const AnalyticsEvent = {
  Play: "play",
} as const;

export function playEventProperties(run: Pick<RunConfig, "mode" | "game">): {
  mode: PlayMode;
  game?: GameId;
} {
  if (run.mode === "flash") {
    return { mode: run.mode };
  }
  return { mode: run.mode, game: run.game };
}

export function trackPlay(run: Pick<RunConfig, "mode" | "game">): void {
  track(AnalyticsEvent.Play, playEventProperties(run));
}

export function redactAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  let parsed: URL;
  try {
    parsed = new URL(event.url);
  } catch {
    return null;
  }

  if (parsed.pathname === "/api" || parsed.pathname.startsWith("/api/")) {
    return null;
  }

  let path = parsed.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    return null;
  }

  if (EMAIL_IN_PATH.test(path)) {
    return null;
  }

  parsed.username = "";
  parsed.password = "";
  parsed.search = "";
  parsed.hash = "";

  return { ...event, url: parsed.toString() };
}
