import { CHUNK_SIZE } from "@/game/engine/GameConfig";

/** World block coordinate → chunk coordinate. */
export function worldToChunk(v: number): number {
  return Math.floor(Math.floor(v) / CHUNK_SIZE);
}

/** World block coordinate → local coordinate inside its chunk (0..CHUNK_SIZE-1). */
export function worldToLocal(v: number): number {
  const b = Math.floor(v);
  return ((b % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}
