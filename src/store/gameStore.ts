import { create } from "zustand";

export type GameStatus = "loading" | "ready" | "playing" | "paused";
export type PausePanel = "main" | "settings";

interface GameStore {
  status: GameStatus;
  loadProgress: number;
  flying: boolean;
  pausePanel: PausePanel;
  lockRefused: boolean;
  setStatus: (status: GameStatus) => void;
  setLoadProgress: (p: number) => void;
  setFlying: (flying: boolean) => void;
  setPausePanel: (panel: PausePanel) => void;
  setLockRefused: (v: boolean) => void;
  reset: () => void;
}

/** UI-facing game state only. Per-frame values live in refs / telemetry, never here. */
export const useGame = create<GameStore>()((set) => ({
  status: "loading",
  loadProgress: 0,
  flying: true,
  pausePanel: "main",
  lockRefused: false,
  setStatus: (status) => set({ status, lockRefused: false, ...(status === "paused" ? { pausePanel: "main" } : {}) }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setFlying: (flying) => set({ flying }),
  setPausePanel: (pausePanel) => set({ pausePanel }),
  setLockRefused: (lockRefused) => set({ lockRefused }),
  reset: () => set({ status: "loading", loadProgress: 0, flying: true, pausePanel: "main", lockRefused: false }),
}));

/** Mutable per-frame numbers the HUD polls a few times a second. */
export const telemetry = { x: 0, y: 0, z: 0, chunks: 0, faces: 0 };
