import type { Season } from "@/types/seasons";
import type { WorldType } from "@/game/world/TerrainGenerator";

export interface SavedWorldMetadata {
  id: string;
  name: string;
  seed: string;
  type: WorldType;
  season: Season;
  createdAt: number;
  lastPlayedAt: number;
}

export interface WorldDiff {
  // Key: "x,y,z" -> blockId
  edits: Record<string, number>;
}

const WORLDS_STORAGE_KEY = "verdant_saved_worlds_meta";
const WORLD_DIFF_PREFIX = "verdant_world_diff_";

export function listSavedWorlds(): SavedWorldMetadata[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WORLDS_STORAGE_KEY);
    if (!raw) return [];
    const list: SavedWorldMetadata[] = JSON.parse(raw);
    return list.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
  } catch {
    return [];
  }
}

export function saveWorldMetadata(meta: SavedWorldMetadata): void {
  if (typeof window === "undefined") return;
  const list = listSavedWorlds().filter((w) => w.id !== meta.id);
  list.unshift(meta);
  localStorage.setItem(WORLDS_STORAGE_KEY, JSON.stringify(list));
}

export function deleteSavedWorld(id: string): void {
  if (typeof window === "undefined") return;
  const list = listSavedWorlds().filter((w) => w.id !== id);
  localStorage.setItem(WORLDS_STORAGE_KEY, JSON.stringify(list));
  localStorage.removeItem(`${WORLD_DIFF_PREFIX}${id}`);
}

export function loadWorldDiff(id: string): WorldDiff {
  if (typeof window === "undefined") return { edits: {} };
  try {
    const raw = localStorage.getItem(`${WORLD_DIFF_PREFIX}${id}`);
    if (!raw) return { edits: {} };
    return JSON.parse(raw);
  } catch {
    return { edits: {} };
  }
}

export function saveWorldBlockEdit(worldId: string, x: number, y: number, z: number, blockId: number): void {
  if (typeof window === "undefined") return;
  const diff = loadWorldDiff(worldId);
  diff.edits[`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`] = blockId;
  localStorage.setItem(`${WORLD_DIFF_PREFIX}${worldId}`, JSON.stringify(diff));
}
