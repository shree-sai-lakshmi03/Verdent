import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Season } from "@/types/seasons";

export interface Settings {
  mouseSensitivity: number;
  flySpeed: number;
  renderDistance: number;
  fov: number;
  shadows: boolean;
  showCoordinates: boolean;
  season: Season;
}

export const DEFAULT_SETTINGS: Settings = {
  mouseSensitivity: 1,
  flySpeed: 12,
  renderDistance: 6,
  fov: 75,
  shadows: true,
  showCoordinates: true,
  season: "spring",
};

export const SETTINGS_LIMITS = {
  mouseSensitivity: { min: 0.2, max: 3, step: 0.05 },
  flySpeed: { min: 4, max: 40, step: 1 },
  renderDistance: { min: 3, max: 10, step: 1 },
  fov: { min: 55, max: 100, step: 1 },
} as const;

interface SettingsStore extends Settings {
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

/** Persisted locally. `skipHydration` — rehydrated from __root after mount to avoid SSR mismatch. */
export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: "verdant-settings",
      version: 2,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ mouseSensitivity, flySpeed, renderDistance, fov, shadows, showCoordinates, season }) => ({
        mouseSensitivity,
        flySpeed,
        renderDistance,
        fov,
        shadows,
        showCoordinates,
        season,
      }),
    },
  ),
);

