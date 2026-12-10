/** Block ids are stored as Uint8 in chunk data. 0 is always air. */
export const BLOCK = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  SNOW: 5,
  GRAVEL: 6,
  OAK_LOG: 7,
  OAK_LEAVES: 8,
  SPRUCE_LOG: 9,
  SPRUCE_LEAVES: 10,
  CHERRY_LOG: 11,
  CHERRY_LEAVES: 12,
  BIRCH_LOG: 13,
  BIRCH_LEAVES: 14,
  WOOD_PLANKS: 15,
  COBBLESTONE: 16,
  BRICKS: 17,
  STONE_BRICKS: 18,
  GLASS: 19,
  BOOKSHELF: 20,
  BEDROCK: 21,
  ASPHALT: 22,
  ROAD_MARKING: 23,
  IRON_BLOCK: 24,
  RED_TILE: 25,
  LANTERN_BLOCK: 26,
} as const;

export type BlockId = (typeof BLOCK)[keyof typeof BLOCK];

export type BlockCategory = "natural" | "wood" | "stone" | "building" | "decorative" | "nature";

/** Atlas tile indices (see rendering/TextureAtlas.ts). */
export const TILE = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  SNOW: 5,
  GRAVEL: 6,
  LOG_SIDE: 7,
  LOG_TOP: 8,
  LEAVES: 9,
  SPRUCE_LOG_SIDE: 10,
  SPRUCE_LOG_TOP: 11,
  SPRUCE_LEAVES: 12,
  CHERRY_LOG_SIDE: 13,
  CHERRY_LOG_TOP: 14,
  CHERRY_LEAVES: 15,
  BIRCH_LOG_SIDE: 16,
  BIRCH_LOG_TOP: 17,
  BIRCH_LEAVES: 18,
  PLANKS: 19,
  COBBLE: 20,
  BRICKS: 21,
  STONE_BRICKS: 22,
  GLASS: 23,
  BOOKSHELF: 24,
  BEDROCK: 25,
  ASPHALT: 26,
  ROAD_MARKING: 27,
  IRON: 28,
  RED_TILE: 29,
  LANTERN_GLOW: 30,
} as const;

export type TileId = (typeof TILE)[keyof typeof TILE];

export interface BlockDefinition {
  id: BlockId;
  key: string;
  name: string;
  category: BlockCategory;
  /** Collides with the player. */
  solid: boolean;
  /** Hides the faces of neighbours it touches. */
  opaque: boolean;
  textures: { top: TileId; side: TileId; bottom: TileId };
}
