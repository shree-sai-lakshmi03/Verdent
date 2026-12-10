import { describe, expect, it } from "vitest";
import { BLOCK } from "@/game/blocks/BlockTypes";
import { CHUNK_SIZE, FLAT_GROUND_LEVEL } from "@/game/engine/GameConfig";
import { createBody, overlapsSolid, stepPlayer, type SolidFn } from "@/game/player/PlayerMovement";
import { meshVolume, paddedIndex, VOLUME_SIZE } from "@/game/rendering/ChunkMesher";
import { WorldGenerator } from "@/game/world/WorldGenerator";
import { worldToChunk, worldToLocal } from "@/utils/coordinates";
import { hashSeed } from "@/utils/seed";

describe("coordinates", () => {
  it("maps negative world coords to the right chunk and local index", () => {
    expect(worldToChunk(-1)).toBe(-1);
    expect(worldToLocal(-1)).toBe(CHUNK_SIZE - 1);
    expect(worldToChunk(16)).toBe(1);
    expect(worldToLocal(16)).toBe(0);
  });
});

describe("world generation", () => {
  it("is deterministic: the same seed generates the same chunk", () => {
    const a = new WorldGenerator(hashSeed("meadow"), "procedural").generateChunk(3, -2);
    const b = new WorldGenerator(hashSeed("meadow"), "procedural").generateChunk(3, -2);
    expect(Buffer.from(a.blocks).equals(Buffer.from(b.blocks))).toBe(true);
  });

  it("different seeds generate different terrain", () => {
    const a = new WorldGenerator(hashSeed("meadow"), "procedural").generateChunk(0, 0);
    const b = new WorldGenerator(hashSeed("tundra"), "procedural").generateChunk(0, 0);
    expect(Buffer.from(a.blocks).equals(Buffer.from(b.blocks))).toBe(false);
  });

  it("flat worlds have grass on top at the flat ground level", () => {
    const c = new WorldGenerator(1, "flat").generateChunk(0, 0);
    expect(c.get(5, FLAT_GROUND_LEVEL, 5)).toBe(BLOCK.GRASS);
    expect(c.get(5, FLAT_GROUND_LEVEL + 1, 5)).toBe(BLOCK.AIR);
  });
});

describe("chunk mesher", () => {
  const single = (blocks: [number, number, number][]) => {
    const vol = new Uint8Array(VOLUME_SIZE);
    for (const [x, y, z] of blocks) vol[paddedIndex(x, y, z)] = BLOCK.STONE;
    return meshVolume(vol);
  };

  it("a lone block emits 6 faces", () => {
    expect(single([[4, 10, 4]]).faceCount).toBe(6);
  });

  it("culls the shared face between two adjacent blocks", () => {
    expect(single([[4, 10, 4], [5, 10, 4]]).faceCount).toBe(10);
  });
});

describe("player movement", () => {
  const floor: SolidFn = (_x, y) => y < 10;

  it("a walking player lands on the ground instead of falling through", () => {
    const b = createBody(0.5, 14, 0.5, false);
    for (let i = 0; i < 120; i++) stepPlayer(b, { forward: 0, strafe: 0, up: false, down: false }, 0, 1 / 60, 12, floor);
    expect(b.y).toBeCloseTo(10, 3);
    expect(b.onGround).toBe(true);
    expect(overlapsSolid(b, floor)).toBe(false);
  });

  it("W moves toward where the camera looks (yaw 0 = -Z)", () => {
    const b = createBody(0.5, 20, 0.5, true);
    for (let i = 0; i < 60; i++) stepPlayer(b, { forward: 1, strafe: 0, up: false, down: false }, 0, 1 / 60, 12, floor);
    expect(b.z).toBeLessThan(-5);
    expect(Math.abs(b.x - 0.5)).toBeLessThan(1e-6);
  });

  it("cannot fly through a solid wall", () => {
    const wall: SolidFn = (x) => x >= 5;
    const b = createBody(0.5, 20, 0.5, true);
    for (let i = 0; i < 120; i++) stepPlayer(b, { forward: 0, strafe: 1, up: false, down: false }, 0, 1 / 60, 30, wall);
    expect(b.x).toBeLessThan(5 - 0.3 + 1e-6);
    expect(overlapsSolid(b, wall)).toBe(false);
  });
});
