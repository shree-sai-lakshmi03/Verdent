import { Canvas } from "@react-three/fiber";
import { memo } from "react";
import * as THREE from "three";
import { PlayerController } from "@/game/player/PlayerController";
import { WorldEnvironment } from "@/game/rendering/WorldEnvironment";
import type { WorldType } from "@/game/world/TerrainGenerator";
import type { Season } from "@/types/seasons";
import { useSettings } from "@/store/settingsStore";
import { useChunkWorld } from "./useChunkWorld";
import { VoxelCreatures } from "@/components/menu/scene/VoxelCreatures";
import { VoxelVillage } from "@/components/menu/scene/VoxelVillage";
import { Waterfall } from "@/components/game-ui/Waterfall";

export interface WorldConfig {
  name: string;
  seed: string;
  type: WorldType;
  season?: Season;
}

const renderRadius = () => useSettings.getState().renderDistance;
const shadowsEnabled = () => useSettings.getState().shadows;

interface GameSceneProps {
  world: WorldConfig;
  selectedBlock?: number;
  onManagerReady?: ((manager: any) => void) | undefined;
}

function GameScene({ world, selectedBlock = 1, onManagerReady }: GameSceneProps) {
  const { group, manager } = useChunkWorld(world.seed, world.type);

  if (onManagerReady) {
    onManagerReady(manager);
  }

  const season = world.season ?? "spring";
  const heightAt = (x: number, z: number) => manager.generator.terrain.heightAt(x, z);

  return (
    <>
      {/* PlayerController is the stepper: it must mount first so it runs before other frame hooks. */}
      <PlayerController manager={manager} selectedBlock={selectedBlock} seedId={world.seed} />
      <WorldEnvironment
        renderRadius={renderRadius}
        shadowsEnabled={shadowsEnabled}
        water={world.type === "procedural"}
        season={season}
      />
      <primitive object={group} />

      {/* Living voxel fauna & village in single-player mode */}
      {world.type === "procedural" && (
        <>
          <VoxelCreatures
            terrainHeightAt={heightAt}
            center={[0, 0]}
            seedId={world.seed}
            isSolidAt={manager.isSolid}
          />
          <VoxelVillage
            terrainHeightAt={heightAt}
            center={[16, -16]}
            season={season}
            isSolidAt={manager.isSolid}
          />
          <Waterfall top={[14, 52, -28]} height={26} width={4} />
        </>
      )}
    </>
  );
}

interface GameWorldProps {
  world: WorldConfig;
  selectedBlock?: number;
  onManagerReady?: (manager: any) => void;
}

/** The game canvas. Memoised so HUD state changes never re-render the 3D tree. */
export const GameWorld = memo(function GameWorld({ world, selectedBlock = 1, onManagerReady }: GameWorldProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 75, near: 0.1, far: 1400, position: [0, 60, 0] }}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
    >
      <GameScene world={world} selectedBlock={selectedBlock} onManagerReady={onManagerReady} />
    </Canvas>
  );
});
