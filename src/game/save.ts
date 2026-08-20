import type { SaveData } from "./types";

const KEY = "star-cadet-v1";

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  stars: {},
  best: {},
  totalCorrect: 0,
  totalPlayed: 0,
  settings: {
    muted: false,
    music: 0.38,
    sfx: 0.55,
    shake: true,
    hints: true,
  },
};

export function loadSave(): SaveData {
  if (typeof window === "undefined") return structuredClone(DEFAULT_SAVE);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      version: 1,
      stars: parsed.stars ?? {},
      best: parsed.best ?? {},
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSave(data: SaveData) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore quota */
  }
}
