import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createAtlasTexture, createTerrainMaterial } from "@/game/blocks/BlockMaterials";
import { ChunkManager } from "@/game/world/ChunkManager";
import type { WorldType } from "@/game/world/TerrainGenerator";
import { WorldGenerator } from "@/game/world/WorldGenerator";
import { hashSeed } from "@/utils/seed";

/** Creates the chunk group, shared terrain material and chunk manager for a seed. */
export function useChunkWorld(seed: string, type: WorldType) {
  const group = useMemo(() => new THREE.Group(), []);
  const world = useMemo(() => {
    const atlas = createAtlasTexture();
    const material = createTerrainMaterial(atlas);
    const generator = new WorldGenerator(hashSeed(seed), type);
    const manager = new ChunkManager(generator, material, group, seed);
    const dispose = () => {
      manager.dispose();
      material.dispose();
      atlas.dispose();
    };
    return { manager, dispose };
  }, [seed, type, group]);

  useEffect(() => world.dispose, [world]);

  return { group, manager: world.manager };
}
