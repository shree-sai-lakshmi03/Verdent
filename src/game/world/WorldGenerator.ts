import { BLOCK } from "@/game/blocks/BlockTypes";
import { CHUNK_SIZE, SEA_LEVEL } from "@/game/engine/GameConfig";
import { Chunk } from "./Chunk";
import { TerrainGenerator, type ColumnInfo, type WorldType } from "./TerrainGenerator";
import { TREE_REACH, isTreeSite, placeTree } from "./TreeGenerator";
import { populateSettlement } from "./SettlementGenerator";

const M = TREE_REACH + 1;
const W = CHUNK_SIZE + M * 2;

/** Produces chunk block data from a seed. Pure: no three.js. */
export class WorldGenerator {
  readonly terrain: TerrainGenerator;

  constructor(
    readonly seed: number,
    readonly type: WorldType,
  ) {
    this.terrain = new TerrainGenerator(seed, type);
  }

  generateChunk(cx: number, cz: number): Chunk {
    const chunk = new Chunk(cx, cz);
    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;
    const cols: ColumnInfo[] = new Array(W * W);
    for (let dz = 0; dz < W; dz++) {
      for (let dx = 0; dx < W; dx++) {
        cols[dz * W + dx] = this.terrain.column(x0 - M + dx, z0 - M + dz);
      }
    }

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const col = cols[(lz + M) * W + (lx + M)]!;
        for (let y = 0; y <= col.height; y++) {
          let id: number = BLOCK.STONE;
          if (y === col.height) id = col.top;
          else if (y > col.height - 4) id = col.sub;
          chunk.set(lx, y, lz, id);
        }
      }
    }

    if (this.type === "procedural") {
      for (let dz = 0; dz < W; dz++) {
        for (let dx = 0; dx < W; dx++) {
          const col = cols[dz * W + dx]!;
          const wx = x0 - M + dx;
          const wz = z0 - M + dz;
          if (isTreeSite(this.seed, wx, wz, col)) placeTree(chunk, this.seed, wx, wz, col);
        }
      }
      // Populate settlements, enterable buildings, roads & railways
      populateSettlement(chunk, cx, cz, this.seed, (x, z) => this.terrain.heightAt(x, z));
    }
    return chunk;
  }

  /** A dry, grassy spot near the origin, with feet just above the ground. */
  findSpawn(): { x: number; y: number; z: number } {
    for (let r = 0; r < 400; r += 4) {
      const steps = Math.max(1, Math.floor((r * Math.PI * 2) / 4));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Math.round(Math.cos(a) * r);
        const z = Math.round(Math.sin(a) * r);
        const col = this.terrain.column(x, z);
        if (col.height > SEA_LEVEL + 1 && col.top === BLOCK.GRASS) {
          return { x: x + 0.5, y: col.height + 1, z: z + 0.5 };
        }
      }
    }
    const h = this.terrain.heightAt(0, 0);
    return { x: 0.5, y: Math.max(h, SEA_LEVEL) + 1, z: 0.5 };
  }
}
