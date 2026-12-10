import { BLOCK } from "@/game/blocks/BlockTypes";
import { CHUNK_SIZE, SEA_LEVEL } from "@/game/engine/GameConfig";
import { hash2, hash3 } from "@/utils/seed";
import type { Chunk } from "./Chunk";
import type { ColumnInfo } from "./TerrainGenerator";

/** Max horizontal reach of a tree from its trunk; chunk generation scans this margin. */
export const TREE_REACH = 2;

export function isTreeSite(seed: number, x: number, z: number, col: ColumnInfo): boolean {
  if (col.top !== BLOCK.GRASS) return false;
  if (col.height <= SEA_LEVEL + 1 || col.height > 64) return false;
  const density = 0.006 + col.forest * 0.05;
  return hash2(seed ^ 0x9e3779b9, x, z) < density;
}

/** Spruce grows more often the higher the ground; lowlands are mostly oak. */
export function isSpruceSite(seed: number, x: number, z: number, col: ColumnInfo): boolean {
  const cold = Math.max(0, Math.min(1, (col.height - (SEA_LEVEL + 7)) / 12));
  return hash2(seed ^ 0x5bd1e995, x, z) < 0.18 + cold * 0.72;
}

export function placeTree(chunk: Chunk, seed: number, wx: number, wz: number, col: ColumnInfo): void {
  const treeChoice = hash2(seed ^ 0x7c9a, wx, wz);
  
  if (isSpruceSite(seed, wx, wz, col)) {
    placeSpruce(chunk, seed, wx, wz, col.height);
  } else if (treeChoice < 0.15 && col.height >= SEA_LEVEL + 2 && col.height <= 58) {
    // Japanese Cherry Blossom (Sakura)
    placeCherry(chunk, seed, wx, wz, col.height);
  } else if (treeChoice < 0.38) {
    // Birch tree with pale trunk & lush light green foliage
    placeBirch(chunk, seed, wx, wz, col.height);
  } else {
    // Rich Oak tree with branching canopy
    placeOak(chunk, seed, wx, wz, col.height);
  }
}

function writer(chunk: Chunk) {
  const x0 = chunk.cx * CHUNK_SIZE;
  const z0 = chunk.cz * CHUNK_SIZE;
  return (x: number, y: number, z: number, id: number, onlyAir: boolean) => {
    const lx = x - x0;
    const lz = z - z0;
    if (lx < 0 || lz < 0 || lx >= CHUNK_SIZE || lz >= CHUNK_SIZE) return;
    if (onlyAir && chunk.get(lx, y, lz) !== BLOCK.AIR) return;
    chunk.set(lx, y, lz, id);
  };
}

/** Tall conical spruce: alternating leaf rings of radius 1 and 2 down the trunk. */
export function placeSpruce(chunk: Chunk, seed: number, wx: number, wz: number, groundY: number): void {
  const put = writer(chunk);
  const trunk = 6 + Math.floor(hash2(seed ^ 0x2c1b, wx, wz) * 4);
  const base = groundY + 1;
  const top = base + trunk - 1;
  const bottomLeaves = base + 2;
  put(wx, top + 1, wz, BLOCK.SPRUCE_LEAVES, true);
  put(wx, top + 2, wz, BLOCK.SPRUCE_LEAVES, true);
  for (let y = top; y >= bottomLeaves; y--) {
    const step = top - y;
    const r = step === 0 ? 1 : step % 2 === 1 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (step === 0 && Math.abs(dx) + Math.abs(dz) > 1) continue;
        if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        if (r === 2 && Math.abs(dx) + Math.abs(dz) === 3 && hash3(seed, wx + dx, y, wz + dz) < 0.35) continue;
        put(wx + dx, y, wz + dz, BLOCK.SPRUCE_LEAVES, true);
      }
    }
  }
  for (let y = base; y <= top; y++) put(wx, y, wz, BLOCK.SPRUCE_LOG, false);
}

/** Writes a simple oak into `chunk`, clipping anything outside its bounds. */
export function placeOak(chunk: Chunk, seed: number, wx: number, wz: number, groundY: number): void {
  const x0 = chunk.cx * CHUNK_SIZE;
  const z0 = chunk.cz * CHUNK_SIZE;
  const trunk = 4 + Math.floor(hash2(seed ^ 0x51ed, wx, wz) * 3);
  const base = groundY + 1;
  const top = base + trunk - 1;

  const put = (x: number, y: number, z: number, id: number, onlyAir: boolean) => {
    const lx = x - x0;
    const lz = z - z0;
    if (lx < 0 || lz < 0 || lx >= CHUNK_SIZE || lz >= CHUNK_SIZE) return;
    if (onlyAir && chunk.get(lx, y, lz) !== BLOCK.AIR) return;
    chunk.set(lx, y, lz, id);
  };

  for (let y = top - 2; y <= top + 1; y++) {
    const r = y <= top - 1 ? 2 : 1;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const corner = Math.abs(dx) === r && Math.abs(dz) === r;
        if (corner && r === 2 && hash3(seed, wx + dx, y, wz + dz) < 0.6) continue;
        if (y === top + 1 && Math.abs(dx) + Math.abs(dz) > 1) continue;
        put(wx + dx, y, wz + dz, BLOCK.OAK_LEAVES, true);
      }
    }
  }
  for (let y = base; y <= top; y++) put(wx, y, wz, BLOCK.OAK_LOG, false);
}

/**
 * Birch Tree: distinctive white-and-dark speckled trunk, slender height,
 * and a stepped cylindrical/oval light-green leaf canopy.
 */
export function placeBirch(chunk: Chunk, seed: number, wx: number, wz: number, groundY: number): void {
  const put = writer(chunk);
  const trunk = 5 + Math.floor(hash2(seed ^ 0x47b2, wx, wz) * 3);
  const base = groundY + 1;
  const top = base + trunk - 1;

  for (let y = base; y <= top; y++) {
    put(wx, y, wz, BLOCK.BIRCH_LOG, false);
  }

  // Rounded layered birch canopy
  for (let y = top - 2; y <= top + 2; y++) {
    const dy = y - top;
    const r = dy === 2 ? 1 : dy === 1 ? 2 : dy === 0 ? 2 : 1;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && hash3(seed, wx + dx, y, wz + dz) < 0.3) continue;
        put(wx + dx, y, wz + dz, BLOCK.BIRCH_LEAVES, true);
      }
    }
  }
}

export function placeCherry(chunk: Chunk, seed: number, wx: number, wz: number, groundY: number): void {
  const put = writer(chunk);
  const base = groundY + 1;
  const trunk = 5 + Math.floor(hash2(seed ^ 0x3f4a, wx, wz) * 2);
  const top = base + trunk;

  // Distinctive branching offset for Japanese cherry tree trunk
  const branchDir = hash2(seed ^ 0x1122, wx, wz) < 0.5 ? 1 : -1;

  // Main trunk with slight lean at the crown
  for (let y = base; y < top; y++) {
    const ox = y > base + 2 ? branchDir : 0;
    put(wx + ox, y, wz, BLOCK.CHERRY_LOG, false);
  }
  // Branch out
  put(wx + branchDir, top, wz, BLOCK.CHERRY_LOG, false);
  put(wx - branchDir, top - 1, wz, BLOCK.CHERRY_LOG, false);

  // Expansive layered cherry blossom foliage
  for (let y = top - 1; y <= top + 2; y++) {
    const dy = y - top;
    let radius = 2;
    if (dy === 2) radius = 1;
    else if (dy === 1 || dy === 0) radius = 3;
    else if (dy === -1) radius = 2;

    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        const dist = Math.abs(dx) + Math.abs(dz);
        if (radius === 3 && dist > 4) continue;
        if (radius === 3 && Math.abs(dx) === 3 && Math.abs(dz) === 3) continue;
        if (radius === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && hash3(seed, wx + dx, y, wz + dz) < 0.4) continue;
        put(wx + dx, y, wz + dz, BLOCK.CHERRY_LEAVES, true);
      }
    }
  }

  // Drooping flower cluster tips around edges
  const tips: [number, number, number][] = [
    [wx + 2, top - 2, wz],
    [wx - 2, top - 2, wz],
    [wx, top - 2, wz + 2],
    [wx, top - 2, wz - 2],
  ];
  for (const [tx, ty, tz] of tips) {
    if (hash3(seed, tx, ty, tz) < 0.65) {
      put(tx, ty, tz, BLOCK.CHERRY_LEAVES, true);
    }
  }
}

