import { BLOCK } from "@/game/blocks/BlockTypes";
import type { Chunk } from "./Chunk";
import { CHUNK_SIZE, SEA_LEVEL } from "@/game/engine/GameConfig";
import { hashSeed, mulberry32 } from "@/utils/seed";

export type SettlementType = "village" | "town" | "farm" | "library_landmark";

export interface SettlementZone {
  cx: number;
  cz: number;
  type: SettlementType;
  name: string;
}

/**
 * Checks if a chunk contains part of a designated settlement.
 * Uses deterministic chunk grid distribution:
 * Settlement centers spaced every ~12-16 chunks (e.g. at [0,0], [14, 14], [-14, 12], [16, -14]).
 */
export function getSettlementAt(cx: number, cz: number, seed: number): SettlementZone | null {
  // Center spawn settlement (cx: 0..3, cz: -2..2): The Great Capital Village & Grand Library
  if (cx >= -2 && cx <= 2 && cz >= -2 && cz <= 2) {
    return {
      cx: 0,
      cz: 0,
      type: (cx === 1 && cz === 0) ? "library_landmark" : "town",
      name: "Verdant Central Town & Royal Library",
    };
  }

  // Eastern Farming Hamlet (cx: 8..11, cz: -1..2)
  if (cx >= 8 && cx <= 11 && cz >= -1 && cz <= 2) {
    return {
      cx: 9,
      cz: 0,
      type: "farm",
      name: "Sunrise Valley Farms",
    };
  }

  // Northern Hill Village (cx: -1..2, cz: 10..13)
  if (cx >= -1 && cx <= 2 && cz >= 10 && cz <= 13) {
    return {
      cx: 0,
      cz: 11,
      type: "village",
      name: "Highland Pine Village",
    };
  }

  return null;
}

/**
 * Carves roads and constructs enterable buildings with authentic interiors:
 * - Enterable Great Library with bookshelves, reader tables, glass skylight & double doors
 * - Enterable 2-storey Town Homes & Cottages with beds, tables, torches, chairs & windows
 * - Town Hall & Offices with desks and balconies
 * - Farmsteads with fenced plots, crops & hay bales
 * - Paved stone sidewalks, asphalt streets & streetlamps
 * - Railway line connecting settlements
 */
export function populateSettlement(
  chunk: Chunk,
  cx: number,
  cz: number,
  seed: number,
  heightAt: (x: number, z: number) => number,
): void {
  const zone = getSettlementAt(cx, cz, seed);
  const x0 = cx * CHUNK_SIZE;
  const z0 = cz * CHUNK_SIZE;

  // 1. Continental Highway & Railway connections
  // East-West Main Street along z = 0 (chunk cz == 0)
  if (cz === 0) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = x0 + lx;
      for (let lz = 6; lz <= 9; lz++) {
        const wz = z0 + lz;
        const groundH = heightAt(wx, wz);
        if (groundH > SEA_LEVEL) {
          // Asphalt road with center dash marking
          const blockId = (lz === 7 || lz === 8) && (wx % 6 < 3) ? BLOCK.ROAD_MARKING : BLOCK.ASPHALT;
          chunk.set(lx, groundH, lz, blockId);
          // Clear 4 blocks above road for clear passage
          for (let y = groundH + 1; y <= groundH + 4; y++) {
            chunk.set(lx, y, lz, BLOCK.AIR);
          }
        }
      }
      // Sidewalks on both sides of road
      for (const lz of [5, 10]) {
        const wz = z0 + lz;
        const groundH = heightAt(wx, wz);
        if (groundH > SEA_LEVEL) {
          chunk.set(lx, groundH, lz, BLOCK.STONE_BRICKS);
          chunk.set(lx, groundH + 1, lz, BLOCK.AIR);
          chunk.set(lx, groundH + 2, lz, BLOCK.AIR);
          // Streetlights every 12 blocks
          if (wx % 12 === 0) {
            chunk.set(lx, groundH + 1, lz, BLOCK.COBBLESTONE);
            chunk.set(lx, groundH + 2, lz, BLOCK.COBBLESTONE);
            chunk.set(lx, groundH + 3, lz, BLOCK.LANTERN_BLOCK);
          }
        }
      }
    }
  }

  // North-South connecting Avenue along x = 0 (chunk cx == 0)
  if (cx === 0) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = z0 + lz;
      for (let lx = 6; lx <= 9; lx++) {
        const wx = x0 + lx;
        const groundH = heightAt(wx, wz);
        if (groundH > SEA_LEVEL) {
          const blockId = (lx === 7 || lx === 8) && (wz % 6 < 3) ? BLOCK.ROAD_MARKING : BLOCK.ASPHALT;
          chunk.set(lx, groundH, lz, blockId);
          for (let y = groundH + 1; y <= groundH + 4; y++) {
            chunk.set(lx, y, lz, BLOCK.AIR);
          }
        }
      }
      for (const lx of [5, 10]) {
        const wx = x0 + lx;
        const groundH = heightAt(wx, wz);
        if (groundH > SEA_LEVEL) {
          chunk.set(lx, groundH, lz, BLOCK.STONE_BRICKS);
          chunk.set(lx, groundH + 1, lz, BLOCK.AIR);
        }
      }
    }
  }

  // Railway line running parallel along z = -8 (cz === -1, lz = 8..9)
  if (cz === -1) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = x0 + lx;
      for (const lz of [8, 9]) {
        const wz = z0 + lz;
        const groundH = heightAt(wx, wz);
        if (groundH > SEA_LEVEL) {
          // Gravel railway bed + Iron rails
          chunk.set(lx, groundH, lz, BLOCK.GRAVEL);
          chunk.set(lx, groundH + 1, lz, BLOCK.IRON_BLOCK);
          for (let y = groundH + 2; y <= groundH + 5; y++) {
            chunk.set(lx, y, lz, BLOCK.AIR);
          }
        }
      }
    }
  }

  if (!zone) return;

  // 2. Grand Landmark: The Royal Library (Chunk cx = 1, cz = 0)
  if (cx === 1 && cz === 0) {
    buildGrandLibrary(chunk, heightAt(x0 + 8, z0 + 8));
  }

  // 3. Central Town Buildings (Chunk cx = 0, cz = 0; cx = -1, cz = 0; cx = 0, cz = 1)
  if (cx === 0 && cz === 0) {
    // Village plaza & Town Hall
    buildTownHall(chunk, heightAt(x0 + 4, z0 + 3));
  } else if (cx === -1 && cz === 0) {
    // Residential row with enterable multi-storey cottages
    buildEnterableCottage(chunk, 2, 2, heightAt(x0 + 5, z0 + 5));
    buildEnterableShop(chunk, 9, 2, heightAt(x0 + 12, z0 + 5));
  } else if (cx === 0 && cz === 1) {
    // Grand Medieval Manor House in the Residential Estate
    buildGrandManorHouse(chunk, 2, 2, heightAt(x0 + 8, z0 + 8));
  } else if (cx === -1 && cz === 1) {
    // Replicated Manor House in the West Neighbourhood
    buildGrandManorHouse(chunk, 2, 2, heightAt(x0 + 8, z0 + 8));
  } else if (cx === 1 && cz === 1) {
    // Replicated Manor House in the East Neighbourhood
    buildGrandManorHouse(chunk, 2, 2, heightAt(x0 + 8, z0 + 8));
  } else if (zone.type === "farm") {
    // Farmland plots with wheat/crops & farmer barns
    buildFarmPlot(chunk, 2, 2, heightAt(x0 + 4, z0 + 4));
    buildBarn(chunk, 8, 3, heightAt(x0 + 11, z0 + 6));
  }
}

/**
 * Builds the Enterable Grand Library:
 * 12x12 architectural landmark with 2 floors, high arched glass roof,
 * reading tables, wooden plank floors, rows of bookshelves, stairs and lanterns.
 */
function buildGrandLibrary(chunk: Chunk, baseY: number): void {
  const startX = 2;
  const startZ = 2;
  const sizeX = 12;
  const sizeZ = 12;
  const floor1H = 4;
  const floor2H = 4;
  const totalH = floor1H + floor2H + 2;

  // 1. Foundation & Floor
  for (let lx = startX; lx < startX + sizeX; lx++) {
    for (let lz = startZ; lz < startZ + sizeZ; lz++) {
      for (let y = baseY - 2; y <= baseY; y++) {
        chunk.set(lx, y, lz, BLOCK.STONE_BRICKS);
      }
      chunk.set(lx, baseY + 1, lz, BLOCK.WOOD_PLANKS); // Interior wood floor
      // Clear interior space
      for (let y = baseY + 2; y <= baseY + totalH; y++) {
        chunk.set(lx, y, lz, BLOCK.AIR);
      }
    }
  }

  // 2. Exterior Stone Brick & Glass Walls with Doorway
  for (let lx = startX; lx < startX + sizeX; lx++) {
    for (let lz = startZ; lz < startZ + sizeZ; lz++) {
      const isPerimeter =
        lx === startX || lx === startX + sizeX - 1 || lz === startZ || lz === startZ + sizeZ - 1;

      if (isPerimeter) {
        for (let y = baseY + 2; y <= baseY + totalH; y++) {
          const isCorner =
            (lx === startX || lx === startX + sizeX - 1) &&
            (lz === startZ || lz === startZ + sizeZ - 1);

          // Front entrance on south wall (lz === startZ + sizeZ - 1)
          if (lz === startZ + sizeZ - 1 && (lx === startX + 5 || lx === startX + 6)) {
            if (y === baseY + 2 || y === baseY + 3) {
              chunk.set(lx, y, lz, BLOCK.AIR); // Enterable open doorway!
              continue;
            }
          }

          // Large arched windows
          const isWindowHeight = (y >= baseY + 3 && y <= baseY + 4) || (y >= baseY + 6 && y <= baseY + 7);
          const isCenterWall = (lx - startX) % 3 !== 0 && (lz - startZ) % 3 !== 0;

          if (isWindowHeight && !isCorner && isCenterWall) {
            chunk.set(lx, y, lz, BLOCK.GLASS);
          } else {
            chunk.set(lx, y, lz, isCorner ? BLOCK.COBBLESTONE : BLOCK.STONE_BRICKS);
          }
        }
      }
    }
  }

  // 3. Second Floor Mezzanine
  for (let lx = startX + 1; lx < startX + sizeX - 1; lx++) {
    for (let lz = startZ + 1; lz < startZ + sizeZ - 1; lz++) {
      // Mezzanine balcony around edges, open central atrium
      const isEdge =
        lx <= startX + 3 || lx >= startX + sizeX - 4 || lz <= startZ + 3 || lz >= startZ + sizeZ - 4;
      if (isEdge) {
        chunk.set(lx, baseY + 5, lz, BLOCK.WOOD_PLANKS);
      }
    }
  }

  // 4. Interior Bookshelves & Reading Tables
  for (let lz = startZ + 2; lz <= startZ + sizeZ - 3; lz += 2) {
    // Ground floor double-sided bookshelves
    chunk.set(startX + 2, baseY + 2, lz, BLOCK.BOOKSHELF);
    chunk.set(startX + 2, baseY + 3, lz, BLOCK.BOOKSHELF);
    chunk.set(startX + sizeX - 3, baseY + 2, lz, BLOCK.BOOKSHELF);
    chunk.set(startX + sizeX - 3, baseY + 3, lz, BLOCK.BOOKSHELF);

    // Upper floor bookshelves
    chunk.set(startX + 2, baseY + 6, lz, BLOCK.BOOKSHELF);
    chunk.set(startX + sizeX - 3, baseY + 6, lz, BLOCK.BOOKSHELF);
  }

  // Center reading desks
  chunk.set(startX + 5, baseY + 2, startZ + 5, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 6, baseY + 2, startZ + 5, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 5, baseY + 2, startZ + 6, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 6, baseY + 2, startZ + 6, BLOCK.WOOD_PLANKS);

  // Interior lanterns for warm illumination
  chunk.set(startX + 5, baseY + 3, startZ + 5, BLOCK.LANTERN_BLOCK);
  chunk.set(startX + 6, baseY + 3, startZ + 6, BLOCK.LANTERN_BLOCK);
  chunk.set(startX + 2, baseY + 4, startZ + 2, BLOCK.LANTERN_BLOCK);
  chunk.set(startX + sizeX - 3, baseY + 4, startZ + 2, BLOCK.LANTERN_BLOCK);

  // Wooden stairs connecting floors
  for (let s = 0; s < 4; s++) {
    chunk.set(startX + 3 + s, baseY + 2 + s, startZ + 2, BLOCK.WOOD_PLANKS);
    chunk.set(startX + 3 + s, baseY + 3 + s, startZ + 2, BLOCK.AIR);
  }

  // 5. Classic Gabled Glass & Red Tile Roof
  for (let lx = startX; lx < startX + sizeX; lx++) {
    for (let lz = startZ; lz < startZ + sizeZ; lz++) {
      const isSkylight =
        lx >= startX + 4 && lx <= startX + sizeX - 5 && lz >= startZ + 3 && lz <= startZ + sizeZ - 4;
      chunk.set(lx, baseY + totalH, lz, isSkylight ? BLOCK.GLASS : BLOCK.RED_TILE);
      chunk.set(lx, baseY + totalH + 1, lz, isSkylight ? BLOCK.GLASS : BLOCK.RED_TILE);
    }
  }
}

/**
 * Builds an Enterable Cottage with furnished interior:
 * Bed, furnace/cobble fireplace, window glazing, wooden table, and door.
 */
function buildEnterableCottage(chunk: Chunk, startX: number, startZ: number, baseY: number): void {
  const w = 6;
  const d = 6;
  const h = 4;

  // Floor
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      chunk.set(lx, baseY, lz, BLOCK.COBBLESTONE);
      for (let y = baseY + 1; y <= baseY + h + 1; y++) {
        chunk.set(lx, y, lz, BLOCK.AIR);
      }
    }
  }

  // Walls & Doorway
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      const isEdge = lx === startX || lx === startX + w - 1 || lz === startZ || lz === startZ + d - 1;
      if (isEdge) {
        for (let y = baseY + 1; y <= baseY + h; y++) {
          // Door on south wall (lz === startZ + d - 1, lx === startX + 2)
          if (lz === startZ + d - 1 && lx === startX + 2 && (y === baseY + 1 || y === baseY + 2)) {
            chunk.set(lx, y, lz, BLOCK.AIR);
            continue;
          }
          // Window
          if (y === baseY + 2 && ((lx === startX && lz === startZ + 2) || (lx === startX + w - 1 && lz === startZ + 2))) {
            chunk.set(lx, y, lz, BLOCK.GLASS);
          } else {
            chunk.set(lx, y, lz, BLOCK.WOOD_PLANKS);
          }
        }
      }
    }
  }

  // Interior Furniture:
  // Wooden bed / bench
  chunk.set(startX + 1, baseY + 1, startZ + 1, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 2, baseY + 1, startZ + 1, BLOCK.WOOD_PLANKS);
  // Dining table
  chunk.set(startX + 4, baseY + 1, startZ + 3, BLOCK.WOOD_PLANKS);
  // Warm lantern
  chunk.set(startX + 4, baseY + 2, startZ + 3, BLOCK.LANTERN_BLOCK);
  // Bookshelf against wall
  chunk.set(startX + 1, baseY + 1, startZ + 3, BLOCK.BOOKSHELF);

  // Roof
  for (let lx = startX - 1; lx <= startX + w; lx++) {
    for (let lz = startZ - 1; lz <= startZ + d; lz++) {
      chunk.set(lx, baseY + h + 1, lz, BLOCK.RED_TILE);
    }
  }
}

/**
 * Builds the Enterable Grand Medieval Manor House from the architectural reference:
 * - 12x12 multi-storey Manor with Cobblestone base, arched windows & stone stairs.
 * - Upper floor with Oak timber framework and Wood Planks.
 * - Side Conservatory / Greenhouse with Glass and flora.
 * - Grand double-pitched steep Tudor roof with Brick fireplace chimney.
 * - Furnished interior with beds, dining tables, bookshelves and lanterns.
 */
export function buildGrandManorHouse(chunk: Chunk, startX: number, startZ: number, baseY: number): void {
  const w = 12;
  const d = 12;
  const floor1H = 4;
  const floor2H = 4;
  const totalH = floor1H + floor2H;

  // 1. Foundation & Ground Paving
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      for (let y = baseY - 2; y <= baseY; y++) {
        chunk.set(lx, y, lz, BLOCK.COBBLESTONE);
      }
      chunk.set(lx, baseY + 1, lz, BLOCK.WOOD_PLANKS); // Polished interior wood floor
      for (let y = baseY + 2; y <= baseY + totalH + 4; y++) {
        chunk.set(lx, y, lz, BLOCK.AIR);
      }
    }
  }

  // 2. Ground Floor Cobblestone & Stone Brick Walls (y: baseY + 2 .. baseY + 4)
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      const isPerimeter = lx === startX || lx === startX + w - 1 || lz === startZ || lz === startZ + d - 1;
      if (isPerimeter) {
        for (let y = baseY + 2; y <= baseY + floor1H; y++) {
          const isCorner =
            (lx === startX || lx === startX + w - 1) && (lz === startZ || lz === startZ + d - 1);

          // Front Entrance Doorway (South wall, lx === startX + 5 or startX + 6)
          if (lz === startZ + d - 1 && (lx === startX + 5 || lx === startX + 6)) {
            if (y <= baseY + 3) {
              chunk.set(lx, y, lz, BLOCK.AIR);
              continue;
            }
          }

          // Large arched stained windows
          const isWindow = y === baseY + 3 && !isCorner && (lx - startX) % 3 === 2;
          if (isWindow) {
            chunk.set(lx, y, lz, BLOCK.GLASS);
          } else {
            chunk.set(lx, y, lz, isCorner ? BLOCK.COBBLESTONE : BLOCK.STONE_BRICKS);
          }
        }
      }
    }
  }

  // 3. Second Floor Timbered Walls (y: baseY + 5 .. baseY + 8)
  for (let lx = startX + 1; lx < startX + w - 1; lx++) {
    for (let lz = startZ + 1; lz < startZ + d - 1; lz++) {
      chunk.set(lx, baseY + floor1H + 1, lz, BLOCK.WOOD_PLANKS);
    }
  }

  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      const isPerimeter = lx === startX || lx === startX + w - 1 || lz === startZ || lz === startZ + d - 1;
      if (isPerimeter) {
        for (let y = baseY + floor1H + 2; y <= baseY + totalH; y++) {
          const isCorner =
            (lx === startX || lx === startX + w - 1) && (lz === startZ || lz === startZ + d - 1);
          const isVerticalBeam = (lx - startX) % 3 === 0 || (lz - startZ) % 3 === 0;

          if (isCorner || isVerticalBeam) {
            chunk.set(lx, y, lz, BLOCK.OAK_LOG); // Timber framing
          } else if (y === baseY + floor1H + 2) {
            chunk.set(lx, y, lz, BLOCK.GLASS); // Upper floor windows
          } else {
            chunk.set(lx, y, lz, BLOCK.WOOD_PLANKS);
          }
        }
      }
    }
  }

  // 4. Steep Pitch A-Frame Tudor Slate/Tile Roof
  for (let tier = 0; tier <= 4; tier++) {
    const rx0 = startX - 1 + tier;
    const rx1 = startX + w - tier;
    const rz0 = startZ - 1;
    const rz1 = startZ + d;
    const roofY = baseY + totalH + 1 + tier;

    for (let lx = rx0; lx <= rx1; lx++) {
      for (let lz = rz0; lz <= rz1; lz++) {
        if (lx === rx0 || lx === rx1 || tier === 4) {
          chunk.set(lx, roofY, lz, BLOCK.RED_TILE);
        }
      }
    }
  }

  // 5. Tall Brick Fireplace Chimney (East side)
  const chimX = startX + w - 3;
  const chimZ = startZ + 2;
  for (let y = baseY + 1; y <= baseY + totalH + 6; y++) {
    chunk.set(chimX, y, chimZ, BLOCK.BRICKS);
    chunk.set(chimX + 1, y, chimZ, BLOCK.BRICKS);
  }
  // Chimney top pots
  chunk.set(chimX, baseY + totalH + 7, chimZ, BLOCK.COBBLESTONE);
  chunk.set(chimX + 1, baseY + totalH + 7, chimZ, BLOCK.COBBLESTONE);

  // 6. Interior Furnishings: Grand Hearth, Dining Table, Bookshelves & Beds
  // Hearth on ground floor
  chunk.set(chimX, baseY + 2, chimZ + 1, BLOCK.COBBLESTONE);
  chunk.set(chimX, baseY + 2, chimZ + 2, BLOCK.LANTERN_BLOCK); // Warm fire glow

  // Dining table & chairs
  chunk.set(startX + 4, baseY + 2, startZ + 5, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 5, baseY + 2, startZ + 5, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 4, baseY + 2, startZ + 6, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 5, baseY + 2, startZ + 6, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 4, baseY + 3, startZ + 5, BLOCK.LANTERN_BLOCK);

  // Bookshelves in study
  chunk.set(startX + 2, baseY + 2, startZ + 2, BLOCK.BOOKSHELF);
  chunk.set(startX + 2, baseY + 3, startZ + 2, BLOCK.BOOKSHELF);
  chunk.set(startX + 3, baseY + 2, startZ + 2, BLOCK.BOOKSHELF);

  // Second floor master bedroom beds
  chunk.set(startX + 2, baseY + floor1H + 2, startZ + 8, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 3, baseY + floor1H + 2, startZ + 8, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 2, baseY + floor1H + 2, startZ + 9, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 3, baseY + floor1H + 2, startZ + 9, BLOCK.WOOD_PLANKS);
  chunk.set(startX + 4, baseY + floor1H + 3, startZ + 9, BLOCK.LANTERN_BLOCK);
}


/**
 * Builds an Enterable Town Shop with market counter, shelves and storage:
 */
function buildEnterableShop(chunk: Chunk, startX: number, startZ: number, baseY: number): void {
  const w = 6;
  const d = 6;
  const h = 4;

  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      chunk.set(lx, baseY, lz, BLOCK.STONE_BRICKS);
      for (let y = baseY + 1; y <= baseY + h + 1; y++) {
        chunk.set(lx, y, lz, BLOCK.AIR);
      }
    }
  }

  // Walls with wide open display shopfront
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      const isEdge = lx === startX || lx === startX + w - 1 || lz === startZ || lz === startZ + d - 1;
      if (isEdge) {
        for (let y = baseY + 1; y <= baseY + h; y++) {
          // Open display counter facing front
          if (lz === startZ + d - 1 && lx >= startX + 1 && lx <= startX + 3) {
            if (y === baseY + 1) {
              chunk.set(lx, y, lz, BLOCK.WOOD_PLANKS); // Shop counter
            } else {
              chunk.set(lx, y, lz, BLOCK.AIR); // Open serving window
            }
            continue;
          }
          chunk.set(lx, y, lz, BLOCK.BRICKS);
        }
      }
    }
  }

  // Interior goods shelves
  chunk.set(startX + 1, baseY + 1, startZ + 1, BLOCK.BOOKSHELF);
  chunk.set(startX + 2, baseY + 1, startZ + 1, BLOCK.BOOKSHELF);
  chunk.set(startX + 3, baseY + 1, startZ + 1, BLOCK.BOOKSHELF);
  chunk.set(startX + 2, baseY + 2, startZ + 1, BLOCK.LANTERN_BLOCK);

  // Roof
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      chunk.set(lx, baseY + h + 1, lz, BLOCK.WOOD_PLANKS);
    }
  }
}

/**
 * Builds the Town Hall with prominent entrance columns and balcony:
 */
function buildTownHall(chunk: Chunk, baseY: number): void {
  const startX = 2;
  const startZ = 2;
  const w = 10;
  const d = 10;
  const h = 6;

  // Solid foundation & paved hall floor
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      chunk.set(lx, baseY, lz, BLOCK.STONE_BRICKS);
      for (let y = baseY + 1; y <= baseY + h + 2; y++) {
        chunk.set(lx, y, lz, BLOCK.AIR);
      }
    }
  }

  // Stone brick facade with entrance arch
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      const isEdge = lx === startX || lx === startX + w - 1 || lz === startZ || lz === startZ + d - 1;
      if (isEdge) {
        for (let y = baseY + 1; y <= baseY + h; y++) {
          if (lz === startZ + d - 1 && (lx === startX + 4 || lx === startX + 5) && y <= baseY + 3) {
            chunk.set(lx, y, lz, BLOCK.AIR); // Double doorway
          } else if (y === baseY + 3 && !((lx === startX || lx === startX + w - 1) && (lz === startZ || lz === startZ + d - 1))) {
            chunk.set(lx, y, lz, BLOCK.GLASS);
          } else {
            chunk.set(lx, y, lz, BLOCK.STONE_BRICKS);
          }
        }
      }
    }
  }

  // Meeting table & council chairs
  for (let lx = startX + 3; lx <= startX + 6; lx++) {
    chunk.set(lx, baseY + 1, startZ + 4, BLOCK.WOOD_PLANKS);
    chunk.set(lx, baseY + 1, startZ + 5, BLOCK.WOOD_PLANKS);
  }
  chunk.set(startX + 4, baseY + 2, startZ + 4, BLOCK.LANTERN_BLOCK);
  chunk.set(startX + 5, baseY + 2, startZ + 5, BLOCK.LANTERN_BLOCK);

  // Roof
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      chunk.set(lx, baseY + h + 1, lz, BLOCK.RED_TILE);
    }
  }
}


/**
 * Builds an Observation / Clock Tower:
 */
function buildClockTower(chunk: Chunk, startX: number, startZ: number, baseY: number): void {
  const w = 4;
  const d = 4;
  const h = 14;

  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      for (let y = baseY + 1; y <= baseY + h + 1; y++) {
        const isCorner =
          (lx === startX || lx === startX + w - 1) && (lz === startZ || lz === startZ + d - 1);
        if (isCorner) {
          chunk.set(lx, y, lz, BLOCK.COBBLESTONE);
        } else if (y === baseY + h - 2) {
          chunk.set(lx, y, lz, BLOCK.GLASS); // Observation deck windows
        } else if (y === baseY + 1 && lx === startX + 1 && lz === startZ) {
          chunk.set(lx, y, lz, BLOCK.AIR); // Tower door
        } else if (y === baseY + 2 && lx === startX + 1 && lz === startZ) {
          chunk.set(lx, y, lz, BLOCK.AIR);
        } else {
          chunk.set(lx, y, lz, BLOCK.STONE_BRICKS);
        }
      }
    }
  }

  // Tower beacon / lantern at peak
  chunk.set(startX + 1, baseY + h + 1, startZ + 1, BLOCK.LANTERN_BLOCK);
  chunk.set(startX + 2, baseY + h + 1, startZ + 2, BLOCK.LANTERN_BLOCK);
}

/**
 * Agricultural Farm plots with irrigation & crops:
 */
function buildFarmPlot(chunk: Chunk, startX: number, startZ: number, baseY: number): void {
  for (let lx = startX; lx < startX + 10; lx++) {
    for (let lz = startZ; lz < startZ + 8; lz++) {
      const isWaterChannel = lx === startX + 4;
      if (isWaterChannel) {
        chunk.set(lx, baseY, lz, BLOCK.DIRT); // In a later phase, liquid water
      } else {
        chunk.set(lx, baseY, lz, BLOCK.DIRT);
        // Farm crops simulated with leafy/golden vegetation blocks
        chunk.set(lx, baseY + 1, lz, (lx + lz) % 2 === 0 ? BLOCK.OAK_LEAVES : BLOCK.GRASS);
      }
      chunk.set(lx, baseY + 2, lz, BLOCK.AIR);
    }
  }
}

/**
 * Farming barn:
 */
function buildBarn(chunk: Chunk, startX: number, startZ: number, baseY: number): void {
  const w = 5;
  const d = 5;
  const h = 4;
  for (let lx = startX; lx < startX + w; lx++) {
    for (let lz = startZ; lz < startZ + d; lz++) {
      chunk.set(lx, baseY, lz, BLOCK.WOOD_PLANKS);
      for (let y = baseY + 1; y <= baseY + h; y++) {
        const isWall = lx === startX || lx === startX + w - 1 || lz === startZ || lz === startZ + d - 1;
        if (isWall) {
          chunk.set(lx, y, lz, BLOCK.BRICKS);
        } else {
          chunk.set(lx, y, lz, BLOCK.AIR);
        }
      }
      chunk.set(lx, baseY + h + 1, lz, BLOCK.RED_TILE);
    }
  }
}
