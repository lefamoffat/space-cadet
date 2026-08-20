import { GameId, type Mission, PlayMode, type Rank, type RankId, type RunConfig } from "./types";

export const RANKS: Rank[] = [
  { id: 1, name: "Cadet", ages: "5–6", blurb: "Sums and take-aways up to 10." },
  { id: 2, name: "Ensign", ages: "6–8", blurb: "Number bonds and facts to 20." },
  { id: 3, name: "Lieutenant", ages: "8–9", blurb: "Two-digit arithmetic and early times." },
  { id: 4, name: "Commander", ages: "9–10", blurb: "Times tables and division facts." },
  { id: 5, name: "Captain", ages: "10–11", blurb: "Bigger products and mixed operations." },
  {
    id: 6,
    name: "Admiral",
    ages: "11–13",
    blurb: "Order of operations, decimals, stretch problems.",
  },
];

export const MISSIONS: Mission[] = [
  {
    id: "a1",
    sector: "Alpha",
    name: "First Sums",
    rank: 1,
    op: "add",
    goal: 12,
    game: GameId.Alley,
    blurb: "Add numbers up to 10. Three waves of Asteroid Alley.",
  },
  {
    id: "a2",
    sector: "Alpha",
    name: "Take Away",
    rank: 1,
    op: "sub",
    goal: 12,
    game: GameId.Alley,
    blurb: "Subtract without going below zero.",
  },
  {
    id: "a3",
    sector: "Alpha",
    name: "Alpha Mix",
    rank: 1,
    op: "mixed",
    goal: 12,
    game: GameId.Hopper,
    blurb: "Make 5, 8, 10 — hop a different bond each pad.",
  },
  {
    id: "b1",
    sector: "Beta",
    name: "Twenty Club",
    rank: 2,
    op: "add",
    goal: 12,
    game: GameId.Hopper,
    blurb: "Number bonds to 20. Every pad is a new way up.",
  },
  {
    id: "b2",
    sector: "Beta",
    name: "Back from 20",
    rank: 2,
    op: "sub",
    goal: 12,
    game: GameId.Hopper,
    blurb: "Subtract within 20. Don't miss the pad.",
  },
  {
    id: "b3",
    sector: "Beta",
    name: "Beta Mix",
    rank: 2,
    op: "mixed",
    goal: 16,
    game: GameId.Warp,
    blurb: "Bonds both ways through Warp Gates.",
  },
  {
    id: "c1",
    sector: "Gamma",
    name: "Hundred Highway",
    rank: 3,
    op: "add",
    goal: 12,
    game: GameId.Warp,
    blurb: "Two-digit addition in the tunnel.",
  },
  {
    id: "c2",
    sector: "Gamma",
    name: "Times Begin",
    rank: 3,
    op: "mul",
    goal: 12,
    game: GameId.Warp,
    blurb: "Multiply with 1–6. Pick the right gate.",
  },
  {
    id: "c3",
    sector: "Gamma",
    name: "Gamma Mix",
    rank: 3,
    op: "mixed",
    goal: 16,
    game: GameId.Alley,
    blurb: "Add, subtract, and early times. Maps will shift.",
  },
  {
    id: "d1",
    sector: "Delta",
    name: "Times Tables",
    rank: 4,
    op: "mul",
    goal: 16,
    game: GameId.Alley,
    blurb: "Facts through 12 × 12 in shifting sectors.",
  },
  {
    id: "d2",
    sector: "Delta",
    name: "Split Squad",
    rank: 4,
    op: "div",
    goal: 16,
    game: GameId.Hopper,
    blurb: "Exact division facts on the pads.",
  },
  {
    id: "d3",
    sector: "Delta",
    name: "Delta Mix",
    rank: 4,
    op: "mixed",
    goal: 16,
    game: GameId.Warp,
    blurb: "All four operations in the tunnel.",
  },
  {
    id: "e1",
    sector: "Epsilon",
    name: "Double Digits",
    rank: 5,
    op: "mul",
    goal: 12,
    game: GameId.Alley,
    blurb: "Two-digit times one-digit. Survive the storm.",
  },
  {
    id: "e2",
    sector: "Epsilon",
    name: "Divide & Conquer",
    rank: 5,
    op: "div",
    goal: 12,
    game: GameId.Hopper,
    blurb: "Larger exact quotients.",
  },
  {
    id: "e3",
    sector: "Epsilon",
    name: "Epsilon Mix",
    rank: 5,
    op: "mixed",
    goal: 16,
    game: GameId.Warp,
    blurb: "Keep the combo alive through the gates.",
  },
  {
    id: "f1",
    sector: "Zeta",
    name: "Mega Multiply",
    rank: 6,
    op: "mul",
    goal: 12,
    game: GameId.Alley,
    blurb: "Bigger products under pressure.",
  },
  {
    id: "f2",
    sector: "Zeta",
    name: "Order of Ops",
    rank: 6,
    op: "mixed",
    goal: 12,
    game: GameId.Hopper,
    blurb: "Parentheses and mixed expressions.",
  },
  {
    id: "f3",
    sector: "Zeta",
    name: "Final Exam",
    rank: 6,
    op: "mixed",
    goal: 20,
    game: GameId.Warp,
    blurb: "Everything the academy taught. Five waves.",
  },
];

export const SECTORS = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"] as const;

export function missionById(id: string): Mission | undefined {
  return MISSIONS.find((m) => m.id === id);
}

export function isUnlocked(id: string, stars: Record<string, number>): boolean {
  const idx = MISSIONS.findIndex((m) => m.id === id);
  if (idx <= 0) return true;
  const prev = MISSIONS[idx - 1];
  return (stars[prev.id] ?? 0) >= 1;
}

export function rankById(id: RankId): Rank {
  return RANKS[id - 1]!;
}

export function configForMission(mission: Mission, hints: boolean): RunConfig {
  return {
    mode: PlayMode.Mission,
    missionId: mission.id,
    rank: mission.rank,
    op: mission.op,
    goal: mission.goal,
    durationSec: 0,
    lives: 3,
    hints,
    game: mission.game,
  };
}

export function configFree(
  rank: RankId,
  op: RunConfig["op"],
  hints: boolean,
  game: GameId = GameId.Alley,
): RunConfig {
  return {
    mode: PlayMode.Free,
    rank,
    op,
    goal: 0,
    durationSec: 0,
    lives: 3,
    hints,
    game,
  };
}

export function configSpeed(
  rank: RankId,
  op: RunConfig["op"],
  hints: boolean,
  game: GameId = GameId.Alley,
): RunConfig {
  return {
    mode: PlayMode.Speed,
    rank,
    op,
    goal: 0,
    durationSec: 60,
    lives: 0,
    hints,
    game,
  };
}

export function configPractice(
  rank: RankId,
  op: RunConfig["op"],
  game: GameId = GameId.Alley,
): RunConfig {
  return {
    mode: PlayMode.Practice,
    rank,
    op,
    goal: 0,
    durationSec: 0,
    lives: 0,
    hints: true,
    game,
  };
}

export function configFlash(rank: RankId, op: RunConfig["op"]): RunConfig {
  return {
    mode: PlayMode.Flash,
    rank,
    op,
    goal: 0,
    durationSec: 60,
    lives: 0,
    hints: false,
    game: GameId.Alley,
  };
}

export function starsFromRun(
  correct: number,
  wrong: number,
  comboMax: number,
  passed: boolean,
): number {
  if (!passed) return 0;
  const total = correct + wrong;
  const acc = total === 0 ? 0 : correct / total;
  let s = 1;
  if (acc >= 0.8) s = 2;
  if (acc >= 0.9 && comboMax >= 5) s = 3;
  return s;
}
