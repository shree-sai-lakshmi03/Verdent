/**
 * Procedural block texture atlas, generated as raw RGBA pixels (no DOM / three.js).
 * Each 16px tile sits inside a 32px cell with an 8px wrapped gutter so mipmaps don't bleed.
 * Pixel row 0 is the bottom of the atlas (matches DataTexture with flipY = false).
 */
import { TILE, type TileId } from "@/game/blocks/BlockTypes";
import { mulberry32 } from "@/utils/seed";

export const TILE_PX = 16;
export const GUTTER = 8;
export const CELL = TILE_PX + GUTTER * 2;
export const ATLAS_COLS = 8;
export const ATLAS_PX = CELL * ATLAS_COLS;

type RGB = [number, number, number];
type Painter = (rand: () => number) => RGB[]; // 16*16, row-major, y = 0 at top

const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
const jitter = (c: RGB, rand: () => number, lo: number, hi: number): RGB =>
  shade(c, lo + rand() * (hi - lo));

function grid(fn: (x: number, y: number) => RGB): RGB[] {
  const out: RGB[] = new Array(TILE_PX * TILE_PX);
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) out[y * TILE_PX + x] = fn(x, y);
  return out;
}

// Natural, Minecraft-inspired palettes: earthy and slightly muted, never neon.
const GRASS: RGB[] = [
  [92, 140, 54],
  [108, 158, 64],
  [120, 170, 70],
  [138, 184, 82],
];
const DIRT: RGB[] = [
  [96, 68, 46],
  [121, 86, 58],
  [134, 96, 66],
  [150, 110, 76],
];

const pick = (pal: RGB[], rand: () => number, weights: number[]): RGB => {
  const r = rand();
  let acc = 0;
  for (let i = 0; i < pal.length; i++) {
    acc += weights[i]!;
    if (r < acc) return jitter(pal[i]!, rand, 0.96, 1.04);
  }
  return jitter(pal[pal.length - 1]!, rand, 0.96, 1.04);
};

const grassPixel = (rand: () => number): RGB => pick(GRASS, rand, [0.14, 0.34, 0.36, 0.16]);
const dirtPixel = (rand: () => number): RGB => pick(DIRT, rand, [0.12, 0.3, 0.4, 0.18]);

/** Value-noise blotches inside a tile, for clustered stone/leaf patterns. */
function blotches(rand: () => number, cell: number): (x: number, y: number) => number {
  const n = Math.ceil(TILE_PX / cell) + 1;
  const v = Array.from({ length: n * n }, () => rand());
  return (x, y) => v[Math.floor(y / cell) * n + Math.floor(x / cell)]!;
}

function logSide(rand: () => number, base: RGB, dark: RGB, light: RGB): RGB[] {
  const cols = Array.from({ length: TILE_PX }, () => rand());
  return grid((x, y) => {
    const c = cols[x]!;
    const knot = rand() < 0.04;
    if (knot || (c < 0.22 && (y + x * 3) % 5 !== 0)) return jitter(dark, rand, 0.94, 1.04);
    if (c > 0.82 && rand() < 0.7) return jitter(light, rand, 0.95, 1.04);
    return jitter(base, rand, 0.93, 1.05);
  });
}

function logTop(rand: () => number, bark: RGB, ringA: RGB, ringB: RGB): RGB[] {
  return grid((x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d > 6.6) return jitter(bark, rand, 0.9, 1.05);
    const ring = Math.floor(d) % 2 === 0;
    return jitter(ring ? ringA : ringB, rand, 0.95, 1.04);
  });
}

function leaves(rand: () => number, pal: RGB[]): RGB[] {
  const b = blotches(rand, 3);
  return grid((x, y) => {
    const r = rand();
    if (r < 0.09) return jitter(pal[0]!, rand, 0.85, 1); // deep gaps between leaves
    const k = b(x, y) * 0.6 + rand() * 0.4;
    return jitter(pal[k < 0.3 ? 1 : k < 0.7 ? 2 : 3]!, rand, 0.95, 1.05);
  });
}

const PAINTERS: Record<TileId, Painter> = {
  [TILE.GRASS_TOP]: (rand) => grid(() => grassPixel(rand)),
  [TILE.DIRT]: (rand) => grid(() => dirtPixel(rand)),
  [TILE.GRASS_SIDE]: (rand) => {
    const depth = Array.from({ length: TILE_PX }, () => 3 + Math.floor(rand() * 2) + (rand() < 0.3 ? 2 : 0));
    return grid((x, y) => {
      if (y < depth[x]!) return shade(grassPixel(rand), 0.92);
      return dirtPixel(rand);
    });
  },
  [TILE.STONE]: (rand) => {
    const b = blotches(rand, 4);
    return grid((x, y) => {
      const k = b(x, y);
      const r = rand();
      if (r < 0.06 || (k < 0.18 && r < 0.4)) return jitter([100, 100, 100], rand, 0.96, 1.03);
      if (k > 0.82 && r < 0.5) return jitter([146, 146, 144], rand, 0.97, 1.03);
      return jitter([124, 124, 122], rand, 0.95, 1.04);
    });
  },
  [TILE.SAND]: (rand) =>
    grid(() => {
      const r = rand();
      if (r < 0.1) return [198, 186, 140];
      if (r < 0.16) return [232, 224, 186];
      return jitter([218, 207, 162], rand, 0.97, 1.03);
    }),
  [TILE.SNOW]: (rand) => grid(() => (rand() < 0.1 ? [214, 226, 236] : jitter([240, 245, 248], rand, 0.98, 1.01))),
  [TILE.GRAVEL]: (rand) => {
    const palette: RGB[] = [
      [116, 110, 106],
      [140, 134, 128],
      [90, 86, 84],
      [126, 114, 102],
    ];
    const cells = Array.from({ length: 64 }, () => palette[Math.floor(rand() * palette.length)]!);
    return grid((x, y) => jitter(cells[(y >> 1) * 8 + (x >> 1)]!, rand, 0.92, 1.06));
  },
  [TILE.LOG_SIDE]: (rand) => logSide(rand, [106, 82, 50], [74, 56, 34], [134, 106, 66]),
  [TILE.LOG_TOP]: (rand) => logTop(rand, [92, 70, 42], [172, 138, 88], [148, 116, 70]),
  [TILE.LEAVES]: (rand) =>
    leaves(rand, [
      [34, 70, 22],
      [58, 106, 34],
      [72, 126, 42],
      [92, 146, 54],
    ]),
  [TILE.SPRUCE_LOG_SIDE]: (rand) => logSide(rand, [62, 44, 26], [42, 29, 17], [80, 58, 35]),
  [TILE.SPRUCE_LOG_TOP]: (rand) => logTop(rand, [56, 40, 24], [126, 94, 58], [104, 78, 46]),
  [TILE.SPRUCE_LEAVES]: (rand) =>
    leaves(rand, [
      [24, 44, 30],
      [40, 70, 46],
      [52, 88, 56],
      [68, 104, 66],
    ]),
  [TILE.CHERRY_LOG_SIDE]: (rand) => logSide(rand, [76, 42, 46], [54, 28, 32], [102, 60, 64]),
  [TILE.CHERRY_LOG_TOP]: (rand) => logTop(rand, [68, 36, 40], [182, 142, 142], [152, 116, 118]),
  [TILE.CHERRY_LEAVES]: (rand) =>
    leaves(rand, [
      [218, 126, 154],
      [242, 162, 186],
      [252, 190, 210],
      [255, 218, 230],
    ]),
  [TILE.BIRCH_LOG_SIDE]: (rand) => {
    return grid((x, y) => {
      const isSpot = rand() < 0.12 && (x > 2 && x < 13);
      if (isSpot) return jitter([48, 48, 48], rand, 0.9, 1.1);
      return jitter([228, 226, 218], rand, 0.96, 1.03);
    });
  },
  [TILE.BIRCH_LOG_TOP]: (rand) => logTop(rand, [210, 206, 198], [195, 175, 135], [178, 158, 118]),
  [TILE.BIRCH_LEAVES]: (rand) =>
    leaves(rand, [
      [42, 85, 28],
      [75, 126, 42],
      [98, 152, 54],
      [118, 172, 68],
    ]),
  [TILE.PLANKS]: (rand) => {
    return grid((x, y) => {
      const plankRow = Math.floor(y / 4);
      const isSeam = y % 4 === 3;
      if (isSeam) return jitter([112, 82, 48], rand, 0.95, 1.05);
      const vertSeam = (plankRow % 2 === 0 ? x === 8 : x === 4 || x === 12);
      if (vertSeam) return jitter([112, 82, 48], rand, 0.95, 1.05);
      return jitter([168, 132, 84], rand, 0.96, 1.04);
    });
  },
  [TILE.COBBLE]: (rand) => {
    const b = blotches(rand, 3);
    return grid((x, y) => {
      const k = b(x, y);
      const isCrack = rand() < 0.14 || (x % 5 === 0 && rand() < 0.4);
      if (isCrack) return jitter([65, 65, 68], rand, 0.95, 1.05);
      if (k > 0.6) return jitter([135, 135, 138], rand, 0.96, 1.04);
      return jitter([105, 105, 108], rand, 0.95, 1.05);
    });
  },
  [TILE.BRICKS]: (rand) => {
    return grid((x, y) => {
      const row = Math.floor(y / 4);
      const isHorizMortar = y % 4 === 3;
      if (isHorizMortar) return [198, 195, 185];
      const isVertMortar = (row % 2 === 0 ? x === 7 || x === 15 : x === 3 || x === 11);
      if (isVertMortar) return [198, 195, 185];
      return jitter([165, 75, 58], rand, 0.92, 1.08);
    });
  },
  [TILE.STONE_BRICKS]: (rand) => {
    return grid((x, y) => {
      const row = Math.floor(y / 8);
      const isHorizLine = y % 8 === 7;
      if (isHorizLine) return [55, 55, 58];
      const isVertLine = (row === 0 ? x === 7 : x === 15);
      if (isVertLine) return [55, 55, 58];
      return jitter([125, 125, 128], rand, 0.94, 1.06);
    });
  },
  [TILE.GLASS]: (rand) => {
    return grid((x, y) => {
      const isBorder = x === 0 || x === 15 || y === 0 || y === 15;
      if (isBorder) return [215, 230, 245];
      const isStreak = (x + y === 8 || x + y === 18) && rand() < 0.7;
      if (isStreak) return [235, 245, 255];
      return [160, 205, 235];
    });
  },
  [TILE.BOOKSHELF]: (rand) => {
    return grid((x, y) => {
      const isShelf = y === 0 || y === 7 || y === 8 || y === 15;
      if (isShelf) return [145, 110, 68];
      const bookColors: RGB[] = [
        [150, 45, 35],
        [38, 92, 142],
        [48, 115, 52],
        [168, 125, 42],
        [105, 55, 118],
      ];
      const bookIdx = Math.floor(x / 3) % bookColors.length;
      return jitter(bookColors[bookIdx]!, rand, 0.93, 1.07);
    });
  },
  [TILE.BEDROCK]: (rand) => {
    return grid((x, y) => {
      const r = rand();
      if (r < 0.3) return [20, 20, 22];
      if (r < 0.7) return [52, 52, 56];
      return [84, 84, 88];
    });
  },
  [TILE.ASPHALT]: (rand) => {
    return grid((x, y) => {
      const noise = rand() * 18 - 9;
      const base = 48 + noise;
      return [base, base, base + 2];
    });
  },
  [TILE.ROAD_MARKING]: (rand) => {
    return grid((x, y) => {
      // White dash stripe along center x in 6..9
      if (x >= 6 && x <= 9 && (y <= 3 || y >= 12 || (y >= 5 && y <= 10))) {
        const noise = rand() * 15;
        return [230 + noise, 230 + noise, 220 + noise];
      }
      const noise = rand() * 16 - 8;
      const base = 48 + noise;
      return [base, base, base + 2];
    });
  },
  [TILE.IRON]: (rand) => {
    return grid((x, y) => {
      const isBorder = x === 0 || x === 15 || y === 0 || y === 15;
      if (isBorder) return [175, 180, 185];
      const noise = rand() * 14;
      return [215 + noise, 220 + noise, 225 + noise];
    });
  },
  [TILE.RED_TILE]: (rand) => {
    return grid((x, y) => {
      const isLine = y % 4 === 0;
      if (isLine) return [130, 45, 35];
      const noise = rand() * 18;
      return [185 + noise, 65 + noise, 50 + noise];
    });
  },
  [TILE.LANTERN_GLOW]: (rand) => {
    return grid((x, y) => {
      const isBorder = x === 0 || x === 15 || y === 0 || y === 15;
      if (isBorder) return [70, 52, 32];
      const noise = rand() * 20;
      return [255, 210 + noise * 0.8, 90 + noise];
    });
  },
};

/** UV rectangle [u0, v0, u1, v1] of a tile's inner 16px area. */
export function tileRect(tile: number): [number, number, number, number] {
  const col = tile % ATLAS_COLS;
  const row = Math.floor(tile / ATLAS_COLS);
  return [
    (col * CELL + GUTTER) / ATLAS_PX,
    (row * CELL + GUTTER) / ATLAS_PX,
    (col * CELL + GUTTER + TILE_PX) / ATLAS_PX,
    (row * CELL + GUTTER + TILE_PX) / ATLAS_PX,
  ];
}

export function buildAtlasPixels(seed = 20261108): Uint8Array {
  const data = new Uint8Array(ATLAS_PX * ATLAS_PX * 4);
  const rand = mulberry32(seed);
  for (const [key, painter] of Object.entries(PAINTERS)) {
    const tile = Number(key);
    const pixels = painter(rand);
    const cx = (tile % ATLAS_COLS) * CELL;
    const cy = Math.floor(tile / ATLAS_COLS) * CELL;
    for (let ay = 0; ay < CELL; ay++) {
      const fromBottom = (((ay - GUTTER) % TILE_PX) + TILE_PX) % TILE_PX;
      const ty = TILE_PX - 1 - fromBottom;
      for (let ax = 0; ax < CELL; ax++) {
        const tx = (((ax - GUTTER) % TILE_PX) + TILE_PX) % TILE_PX;
        const c = pixels[ty * TILE_PX + tx]!;
        const i = ((cy + ay) * ATLAS_PX + (cx + ax)) * 4;
        data[i] = Math.max(0, Math.min(255, Math.round(c[0])));
        data[i + 1] = Math.max(0, Math.min(255, Math.round(c[1])));
        data[i + 2] = Math.max(0, Math.min(255, Math.round(c[2])));
        data[i + 3] = 255;
      }
    }
  }
  return data;
}
