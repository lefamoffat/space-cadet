import { create } from "zustand";
import {
  configFlash,
  configForMission,
  configFree,
  configPractice,
  configSpeed,
  missionById,
} from "@/game/curriculum";
import { DEFAULT_SAVE, loadSave, writeSave } from "@/game/save";
import {
  GameId,
  type Operation,
  type RankId,
  type RunConfig,
  type RunResult,
  type SaveData,
  type Screen,
} from "@/game/types";
import { trackPlay } from "@/lib/analytics";

interface AppState {
  screen: Screen;
  save: SaveData;
  run: RunConfig | null;
  result: RunResult | null;
  setupRank: RankId;
  setupOp: Operation;
  setupGame: GameId;
  go: (screen: Screen) => void;
  hydrate: () => void;
  setSave: (patch: Partial<SaveData> | ((s: SaveData) => SaveData)) => void;
  startMission: (id: string) => void;
  startFree: () => void;
  startSpeed: () => void;
  startPractice: () => void;
  startFlash: () => void;
  finish: (result: RunResult) => void;
}

export const useApp = create<AppState>((set, get) => ({
  screen: "title",
  save: structuredClone(DEFAULT_SAVE),
  run: null,
  result: null,
  setupRank: 1,
  setupOp: "add",
  setupGame: GameId.Alley,
  go: (screen) => set({ screen }),
  hydrate: () => set({ save: loadSave() }),
  setSave: (patch) => {
    const prev = get().save;
    const next =
      typeof patch === "function"
        ? patch(prev)
        : { ...prev, ...patch, settings: { ...prev.settings, ...(patch.settings ?? {}) } };
    writeSave(next);
    set({ save: next });
  },
  startMission: (id) => {
    const m = missionById(id);
    if (!m) return;
    const run = configForMission(m, get().save.settings.hints);
    trackPlay(run);
    set({ run, screen: "play", result: null });
  },
  startFree: () => {
    const { setupRank, setupOp, setupGame, save } = get();
    const run = configFree(setupRank, setupOp, save.settings.hints, setupGame);
    trackPlay(run);
    set({ run, screen: "play", result: null });
  },
  startSpeed: () => {
    const { setupRank, setupOp, setupGame, save } = get();
    const run = configSpeed(setupRank, setupOp, save.settings.hints, setupGame);
    trackPlay(run);
    set({ run, screen: "play", result: null });
  },
  startPractice: () => {
    const { setupRank, setupOp, setupGame } = get();
    const run = configPractice(setupRank, setupOp, setupGame);
    trackPlay(run);
    set({ run, screen: "play", result: null });
  },
  startFlash: () => {
    const { setupRank, setupOp } = get();
    const run = configFlash(setupRank, setupOp);
    trackPlay(run);
    set({ run, screen: "flash", result: null });
  },
  finish: (result) => {
    const { save } = get();
    const key =
      result.config.missionId ??
      `${result.config.game}-${result.config.mode}-${result.config.rank}-${result.config.op}`;
    const stars = { ...save.stars };
    if (result.config.missionId) {
      stars[result.config.missionId] = Math.max(stars[result.config.missionId] ?? 0, result.stars);
    }
    const best = { ...save.best, [key]: Math.max(save.best[key] ?? 0, result.score) };
    const next: SaveData = {
      ...save,
      stars,
      best,
      totalCorrect: save.totalCorrect + result.correct,
      totalPlayed: save.totalPlayed + result.correct + result.wrong,
    };
    writeSave(next);
    set({ save: next, result, screen: "result" });
  },
}));
