export type Operation = "add" | "sub" | "mul" | "div" | "mixed";
export type RankId = 1 | 2 | 3 | 4 | 5 | 6;

export enum PlayMode {
  Mission = "mission",
  Free = "free",
  Speed = "speed",
  Practice = "practice",
  Flash = "flash",
}

export enum GameId {
  Alley = "alley",
  Hopper = "hopper",
  Warp = "warp",
}
export type Screen =
  | "title"
  | "hub"
  | "campaign"
  | "setup"
  | "play"
  | "flash"
  | "result"
  | "board"
  | "how";

export interface Problem {
  prompt: string;
  answer: number;
  distractors: number[];
  kind: Operation | "order" | "missing";
}

export interface Rank {
  id: RankId;
  name: string;
  ages: string;
  blurb: string;
}

export interface Mission {
  id: string;
  sector: string;
  name: string;
  rank: RankId;
  op: Operation;
  goal: number;
  blurb: string;
  game: GameId;
}

export interface RunConfig {
  mode: PlayMode;
  missionId?: string;
  rank: RankId;
  op: Operation;
  goal: number;
  durationSec: number;
  lives: number;
  hints: boolean;
  game: GameId;
}

export interface RunResult {
  score: number;
  correct: number;
  wrong: number;
  comboMax: number;
  stars: number;
  passed: boolean;
  wave: number;
  game: GameId;
  config: RunConfig;
}

export interface SaveData {
  version: 1;
  stars: Record<string, number>;
  best: Record<string, number>;
  totalCorrect: number;
  totalPlayed: number;
  settings: {
    muted: boolean;
    music: number;
    sfx: number;
    shake: boolean;
    hints: boolean;
  };
}

export type HudSnapshot = {
  prompt: string;
  score: number;
  lives: number;
  combo: number;
  remaining: number;
  goal: number;
  paused: boolean;
  over: boolean;
  feedback: string | null;
  feedbackOk: boolean;
  wave: number;
  biome: string;
  banner: string | null;
  game: GameId;
};
