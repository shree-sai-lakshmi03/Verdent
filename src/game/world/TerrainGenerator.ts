import { BLOCK } from "@/game/blocks/BlockTypes";
import { FLAT_GROUND_LEVEL, SEA_LEVEL, WORLD_HEIGHT } from "@/game/engine/GameConfig";
import { createNoise2D, fbm2, lerp, smoothstep, type Noise2D } from "@/utils/noise";

export type WorldType = "procedural" | "flat";

export type Biome = "plains" | "forest" | "mountains" | "sandy" | "lakeside";

export interface ColumnInfo {
  height: number; // y of the top solid block
  top: number;
  sub: number;
  forest: number; // 0..1 tree density factor
  biome: Biome;
}

/** Deterministic heightmap + surface rules. Same seed → same terrain. */
export class TerrainGenerator {
  private readonly nCont: Noise2D;
  private readonly nHills: Noise2D;
  private readonly nMount: Noise2D;
  private readonly nRidge: Noise2D;
  private readonly nRiver: Noise2D;
  private readonly nDry: Noise2D;
  private readonly nForest: Noise2D;
  private readonly nDetail: Noise2D;

  constructor(
    readonly seed: number,
    readonly type: WorldType,
  ) {
    this.nCont = createNoise2D(seed ^ 0x1001);
    this.nHills = createNoise2D(seed ^ 0x2002);
    this.nMount = createNoise2D(seed ^ 0x3003);
    this.nRidge = createNoise2D(seed ^ 0x4004);
    this.nRiver = createNoise2D(seed ^ 0x5005);
    this.nDry = createNoise2D(seed ^ 0x6006);
    this.nForest = createNoise2D(seed ^ 0x7007);
    this.nDetail = createNoise2D(seed ^ 0x8008);
  }

  private mountainMask(x: number, z: number): number {
    return smoothstep(0.02, 0.55, this.nMount(x / 320, z / 320));
  }

  heightAt(x: number, z: number): number {
    if (this.type === "flat") return FLAT_GROUND_LEVEL;
    const mask = this.mountainMask(x, z);
    const c = this.nCont(x * 0.0025, z * 0.0025);
    const hills = fbm2(this.nHills, x / 72, z / 72, 4);
    // Dramatic mountain ridgelines with stepped terraces
    const r = 1 - Math.abs(fbm2(this.nRidge, x / 140, z / 140, 5));
    const cliff = fbm2(this.nDetail, x / 40, z / 40, 3);
    
    // Base terrain: serene valleys with rolling meadows
    let h = SEA_LEVEL + 4 + c * 7 + hills * 6 * (1 + mask * 0.5);

    // Towering alpine peaks reaching up to snow-line (y = 70-85)
    if (mask > 0.05) {
      const peakHeight = (r * r * 45) + (cliff * 6);
      h += mask * (8 + peakHeight);
    }

    // Rivers: winding river valleys carved deep with rocky shores
    const rv = Math.abs(this.nRiver(x / 260, z / 260));
    const width = 0.045;
    if (rv < width) {
      const carve = smoothstep(0, 1, 1 - rv / width) * (1 - mask * 0.7);
      h = lerp(h, SEA_LEVEL - 3, carve);
    }

    // Smooth soft clamp near ceiling
    if (h > 84) h = 84 + (h - 84) * 0.25;
    return Math.max(3, Math.min(WORLD_HEIGHT - 6, Math.floor(h)));
  }

  column(x: number, z: number): ColumnInfo {
    if (this.type === "flat") {
      return { height: FLAT_GROUND_LEVEL, top: BLOCK.GRASS, sub: BLOCK.DIRT, forest: 0, biome: "plains" };
    }
    const height = this.heightAt(x, z);
    const mask = this.mountainMask(x, z);
    const dry = this.nDry(x / 300, z / 300);
    const forest = smoothstep(-0.1, 0.55, this.nForest(x / 140, z / 140));
    const detail = this.nDetail(x / 18, z / 18);

    if (height <= SEA_LEVEL - 3) {
      const top = detail > 0.35 ? BLOCK.GRAVEL : BLOCK.SAND;
      return { height, top, sub: BLOCK.SAND, forest: 0, biome: "lakeside" };
    }
    if (height <= SEA_LEVEL + 1) {
      return { height, top: BLOCK.SAND, sub: BLOCK.SAND, forest: 0, biome: "lakeside" };
    }
    if (height >= 68 + Math.round(detail * 3)) {
      return { height, top: BLOCK.SNOW, sub: BLOCK.STONE, forest: 0, biome: "mountains" };
    }
    if (mask > 0.55 && height > 50) {
      return { height, top: BLOCK.STONE, sub: BLOCK.STONE, forest: 0, biome: "mountains" };
    }
    if (dry > 0.45 && mask < 0.25) {
      return { height, top: BLOCK.SAND, sub: BLOCK.SAND, forest: 0, biome: "sandy" };
    }
    return {
      height,
      top: BLOCK.GRASS,
      sub: BLOCK.DIRT,
      forest,
      biome: forest > 0.5 ? "forest" : "plains",
    };
  }
}
