import { starsFromRun } from "./curriculum";
import type { SpriteBank } from "./sprites";
import {
  GameId,
  type HudSnapshot,
  PlayMode,
  type RankId,
  type RunConfig,
  type RunResult,
} from "./types";

export const GAMES: { id: GameId; name: string; blurb: string }[] = [
  {
    id: GameId.Alley,
    name: "Asteroid Alley",
    blurb: "Blast the rock with the right answer. Maps shift as waves climb.",
  },
  {
    id: GameId.Hopper,
    name: "Orbit Hopper",
    blurb: "Make the target. Each pad is a different way to get there — 1+3, 2+2, 4+4.",
  },
  {
    id: GameId.Warp,
    name: "Warp Gates",
    blurb: "Same idea, one shot: pick the expression that makes the target before the tunnel hits.",
  },
];

export type BiomeId = "nebula" | "ice" | "solar" | "debris" | "void";

export interface Biome {
  id: BiomeId;
  name: string;
  veil: string;
  star: string;
  accent: string;
  speed: number;
  extraRocks: number;
  yBand: number;
}

export const BIOMES: Biome[] = [
  {
    id: "nebula",
    name: "Nebula Drift",
    veil: "rgba(7,18,31,0.38)",
    star: "#d7e7ff",
    accent: "#5ee7ff",
    speed: 1,
    extraRocks: 0,
    yBand: 1,
  },
  {
    id: "ice",
    name: "Ice Ring",
    veil: "rgba(20,50,80,0.42)",
    star: "#c8f2ff",
    accent: "#9ae8ff",
    speed: 0.94,
    extraRocks: 0,
    yBand: 0.7,
  },
  {
    id: "solar",
    name: "Solar Wake",
    veil: "rgba(40,18,8,0.4)",
    star: "#ffe0b8",
    accent: "#ffb25a",
    speed: 1.06,
    extraRocks: 0,
    yBand: 1.15,
  },
  {
    id: "debris",
    name: "Debris Field",
    veil: "rgba(28,22,16,0.45)",
    star: "#efe4d4",
    accent: "#e8c48a",
    speed: 1,
    extraRocks: 1,
    yBand: 1.25,
  },
  {
    id: "void",
    name: "Void Storm",
    veil: "rgba(24,10,40,0.46)",
    star: "#e4d4ff",
    accent: "#c9a6ff",
    speed: 1.08,
    extraRocks: 0,
    yBand: 1.4,
  },
];

export const PROBLEMS_PER_WAVE = 4;

export function waveOf(solved: number): number {
  return Math.floor(Math.max(0, solved) / PROBLEMS_PER_WAVE) + 1;
}

export function biomeAt(wave: number): Biome {
  const sector = Math.floor(Math.max(0, wave - 1) / 3);
  return BIOMES[sector % BIOMES.length]!;
}

export function isWarmup(wave: number): boolean {
  return wave <= 3;
}

/**
 * Tetris-style pace: waves 1–3 are the same slow warmup, then
 * stepped gear-changes every 3 waves. One curve for every game.
 */
export function speedMul(wave: number): number {
  const w = Math.min(Math.max(1, wave), 24);
  if (w <= 3) return 0.4;
  if (w <= 6) return 0.55;
  if (w <= 9) return 0.72;
  if (w <= 12) return 0.9;
  if (w <= 15) return 1.08;
  if (w <= 18) return 1.24;
  if (w <= 21) return 1.38;
  return 1.5;
}

/** Seconds a threat should take to reach the player. Cadet warmup is leisurely. */
export function reactionSec(rank: RankId, wave: number): number {
  const w = Math.min(Math.max(1, wave), 24);
  const cadet = rank <= 2;
  const steps = cadet
    ? [
        8.5, 8.5, 8.5, 7.0, 7.0, 7.0, 5.6, 5.6, 5.6, 4.5, 4.5, 4.5, 3.6, 3.6, 3.6, 3.0, 3.0, 3.0,
        2.5, 2.5, 2.5, 2.2, 2.2, 2.2,
      ]
    : [
        6.8, 6.8, 6.8, 5.6, 5.6, 5.6, 4.6, 4.6, 4.6, 3.7, 3.7, 3.7, 3.0, 3.0, 3.0, 2.5, 2.5, 2.5,
        2.1, 2.1, 2.1, 1.85, 1.85, 1.85,
      ];
  return steps[w - 1] ?? 2.2;
}

export function betweenRound(wave: number, ok: boolean): number {
  if (wave <= 3) return ok ? 1.15 : 1.3;
  if (wave <= 6) return ok ? 0.85 : 1.05;
  return ok ? 0.55 : 0.85;
}

export function paceBanner(
  wave: number,
  biome: string,
  first: boolean,
  biomeChanged: boolean,
  waveChanged: boolean,
): string | null {
  if (first) return isWarmup(wave) ? `Wave ${wave} · Warmup` : `Wave ${wave} · ${biome}`;
  if (waveChanged && wave === 4) return "Picking up speed";
  if (biomeChanged) return biome;
  if (waveChanged) return `Wave ${wave}`;
  return null;
}

export function rockCount(rank: RankId, wave: number, biome: Biome): number {
  let n = rank <= 1 ? 3 : 4;
  if (wave <= 3) n = Math.min(n, 3);
  n += wave <= 3 ? 0 : biome.extraRocks;
  if (wave >= 12 && rank >= 3) n += 1;
  return Math.min(5, n);
}

export function yBandFor(rank: RankId, wave: number, biome: Biome): number {
  const base = rank <= 2 ? 70 : rank <= 4 ? 120 : 170;
  return base * biome.yBand * (wave <= 2 ? 0.55 : 1);
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sprites: SpriteBank,
  biome: Biome,
) {
  const img = sprites.biomes[biome.id] ?? sprites.nebula;
  if (img) {
    ctx.globalAlpha = 0.62;
    const scale = Math.max(w / img.width, h / img.height);
    ctx.drawImage(
      img,
      (w - img.width * scale) / 2,
      (h - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    );
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = "#07121f";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = biome.veil;
  ctx.fillRect(0, 0, w, h);
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  accent = "rgba(94,231,255,0.55)",
) {
  ctx.save();
  ctx.font = `800 ${text.length > 7 ? 13 : text.length > 4 ? 16 : 20}px Nunito, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = Math.max(36, ctx.measureText(text).width + 16);
  const h = 28;
  ctx.fillStyle = "rgba(7,18,31,0.88)";
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#eef3f8";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export function emptyHud(): HudSnapshot {
  return {
    prompt: "",
    score: 0,
    lives: 0,
    combo: 0,
    remaining: 0,
    goal: 0,
    paused: false,
    over: false,
    feedback: null,
    feedbackOk: false,
    wave: 1,
    biome: BIOMES[0]!.name,
    banner: null,
    game: GameId.Alley,
  };
}

export function buildResult(
  config: RunConfig,
  stats: {
    score: number;
    correct: number;
    wrong: number;
    comboMax: number;
    wave: number;
    passedAttempt: boolean;
  },
): RunResult {
  const { score, correct, wrong, comboMax, wave, passedAttempt } = stats;
  const missionPass = passedAttempt && (config.goal === 0 || correct >= config.goal);
  const endless = config.goal === 0 && config.durationSec === 0;
  const didPass =
    config.mode === PlayMode.Speed || config.mode === PlayMode.Practice
      ? correct > 0
      : endless
        ? wave >= 2 || correct >= 4
        : missionPass;
  const stars =
    config.mode === PlayMode.Mission
      ? starsFromRun(correct, wrong, comboMax, didPass)
      : endless
        ? wave >= 12
          ? 3
          : wave >= 7
            ? 2
            : wave >= 3
              ? 1
              : 0
        : didPass
          ? correct >= 8
            ? 2
            : 1
          : 0;
  return {
    score,
    correct,
    wrong,
    comboMax,
    stars,
    passed: didPass,
    wave,
    game: config.game,
    config,
  };
}

export function gameName(id: GameId): string {
  return GAMES.find((g) => g.id === id)?.name ?? "Arcade";
}
