import { BLOCK, TILE, type BlockDefinition, type BlockId, type TileId } from "./BlockTypes";

const t = (top: TileId, side: TileId = top, bottom: TileId = top) => ({ top, side, bottom });

export const BLOCK_DEFINITIONS: BlockDefinition[] = [
  { id: BLOCK.AIR, key: "air", name: "Air", category: "natural", solid: false, opaque: false, textures: t(TILE.DIRT) },
  { id: BLOCK.GRASS, key: "grass", name: "Grass", category: "natural", solid: true, opaque: true, textures: t(TILE.GRASS_TOP, TILE.GRASS_SIDE, TILE.DIRT) },
  { id: BLOCK.DIRT, key: "dirt", name: "Dirt", category: "natural", solid: true, opaque: true, textures: t(TILE.DIRT) },
  { id: BLOCK.STONE, key: "stone", name: "Stone", category: "stone", solid: true, opaque: true, textures: t(TILE.STONE) },
  { id: BLOCK.SAND, key: "sand", name: "Sand", category: "natural", solid: true, opaque: true, textures: t(TILE.SAND) },
  { id: BLOCK.SNOW, key: "snow", name: "Snow", category: "natural", solid: true, opaque: true, textures: t(TILE.SNOW) },
  { id: BLOCK.GRAVEL, key: "gravel", name: "Gravel", category: "natural", solid: true, opaque: true, textures: t(TILE.GRAVEL) },
  { id: BLOCK.OAK_LOG, key: "oak_log", name: "Oak Log", category: "wood", solid: true, opaque: true, textures: t(TILE.LOG_TOP, TILE.LOG_SIDE, TILE.LOG_TOP) },
  { id: BLOCK.OAK_LEAVES, key: "oak_leaves", name: "Oak Leaves", category: "nature", solid: true, opaque: true, textures: t(TILE.LEAVES) },
  { id: BLOCK.SPRUCE_LOG, key: "spruce_log", name: "Spruce Log", category: "wood", solid: true, opaque: true, textures: t(TILE.SPRUCE_LOG_TOP, TILE.SPRUCE_LOG_SIDE, TILE.SPRUCE_LOG_TOP) },
  { id: BLOCK.SPRUCE_LEAVES, key: "spruce_leaves", name: "Spruce Leaves", category: "nature", solid: true, opaque: true, textures: t(TILE.SPRUCE_LEAVES) },
  { id: BLOCK.CHERRY_LOG, key: "cherry_log", name: "Cherry Log", category: "wood", solid: true, opaque: true, textures: t(TILE.CHERRY_LOG_TOP, TILE.CHERRY_LOG_SIDE, TILE.CHERRY_LOG_TOP) },
  { id: BLOCK.CHERRY_LEAVES, key: "cherry_leaves", name: "Cherry Blossom Leaves", category: "nature", solid: true, opaque: true, textures: t(TILE.CHERRY_LEAVES) },
  { id: BLOCK.BIRCH_LOG, key: "birch_log", name: "Birch Log", category: "wood", solid: true, opaque: true, textures: t(TILE.BIRCH_LOG_TOP, TILE.BIRCH_LOG_SIDE, TILE.BIRCH_LOG_TOP) },
  { id: BLOCK.BIRCH_LEAVES, key: "birch_leaves", name: "Birch Leaves", category: "nature", solid: true, opaque: true, textures: t(TILE.BIRCH_LEAVES) },
  { id: BLOCK.WOOD_PLANKS, key: "wood_planks", name: "Wood Planks", category: "building", solid: true, opaque: true, textures: t(TILE.PLANKS) },
  { id: BLOCK.COBBLESTONE, key: "cobblestone", name: "Cobblestone", category: "building", solid: true, opaque: true, textures: t(TILE.COBBLE) },
  { id: BLOCK.BRICKS, key: "bricks", name: "Clay Bricks", category: "building", solid: true, opaque: true, textures: t(TILE.BRICKS) },
  { id: BLOCK.STONE_BRICKS, key: "stone_bricks", name: "Stone Bricks", category: "building", solid: true, opaque: true, textures: t(TILE.STONE_BRICKS) },
  { id: BLOCK.GLASS, key: "glass", name: "Glass", category: "building", solid: true, opaque: false, textures: t(TILE.GLASS) },
  { id: BLOCK.BOOKSHELF, key: "bookshelf", name: "Bookshelf", category: "decorative", solid: true, opaque: true, textures: t(TILE.PLANKS, TILE.BOOKSHELF, TILE.PLANKS) },
  { id: BLOCK.BEDROCK, key: "bedrock", name: "Bedrock", category: "natural", solid: true, opaque: true, textures: t(TILE.BEDROCK) },
  { id: BLOCK.ASPHALT, key: "asphalt", name: "Asphalt Road", category: "building", solid: true, opaque: true, textures: t(TILE.ASPHALT) },
  { id: BLOCK.ROAD_MARKING, key: "road_marking", name: "Road Marking", category: "building", solid: true, opaque: true, textures: t(TILE.ROAD_MARKING, TILE.ASPHALT, TILE.ASPHALT) },
  { id: BLOCK.IRON_BLOCK, key: "iron_block", name: "Iron Block", category: "building", solid: true, opaque: true, textures: t(TILE.IRON) },
  { id: BLOCK.RED_TILE, key: "red_tile", name: "Red Roof Tile", category: "building", solid: true, opaque: true, textures: t(TILE.RED_TILE) },
  { id: BLOCK.LANTERN_BLOCK, key: "lantern_block", name: "Lantern Block", category: "decorative", solid: true, opaque: true, textures: t(TILE.LANTERN_GLOW) },
];

const MAX_ID = 256;
/** Flat lookup tables so the mesher and physics avoid object access in hot loops. */
export const SOLID = new Uint8Array(MAX_ID);
export const OPAQUE = new Uint8Array(MAX_ID);
export const TILE_TOP = new Uint8Array(MAX_ID);
export const TILE_SIDE = new Uint8Array(MAX_ID);
export const TILE_BOTTOM = new Uint8Array(MAX_ID);

for (const def of BLOCK_DEFINITIONS) {
  SOLID[def.id] = def.solid ? 1 : 0;
  OPAQUE[def.id] = def.opaque ? 1 : 0;
  TILE_TOP[def.id] = def.textures.top;
  TILE_SIDE[def.id] = def.textures.side;
  TILE_BOTTOM[def.id] = def.textures.bottom;
}

export function getBlockDefinition(id: number): BlockDefinition | undefined {
  return BLOCK_DEFINITIONS[id];
}

export function isSolidBlock(id: number): boolean {
  return SOLID[id] === 1;
}

export type { BlockId };
