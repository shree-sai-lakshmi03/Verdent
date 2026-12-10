import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useChunkWorld } from "@/game/engine/useChunkWorld";
import { WorldEnvironment } from "@/game/rendering/WorldEnvironment";
import { cn } from "@/lib/utils";
import { HangingLanterns } from "./scene/HangingLanterns";
import { VoxelClouds } from "./scene/VoxelClouds";
import { SeasonalParticles } from "./scene/SeasonalParticles";
import { VoxelCreatures } from "./scene/VoxelCreatures";
import { VoxelVillage } from "./scene/VoxelVillage";
import { VegetationDetail } from "./scene/VegetationDetail";
import { useSettings } from "@/store/settingsStore";
import { SEASONS } from "@/types/seasons";

/**
 * A fixed, hand-picked viewpoint over a lake valley with spruce/oak forest and distant
 * peaks (found by scanning the generator). The camera sweeps gently around `yaw`.
 */
const VIEW = { seed: "glade", x: 552, z: -240, yaw: 4.32 };
const MENU_RADIUS = 9;
const SWEEP = 0.22; // radians either side of the base yaw
const SWEEP_SPEED = 0.028; // slightly slower for more cinematic drift

const radius = () => MENU_RADIUS;
const shadows = () => true;

function readView() {
  if (!import.meta.env.DEV || typeof window === "undefined") return VIEW;
  const raw = new URLSearchParams(window.location.search).get("view");
  if (!raw) return VIEW;
  const [seed, x, z, yaw] = raw.split(",");
  return { seed: seed || VIEW.seed, x: Number(x) || VIEW.x, z: Number(z) || VIEW.z, yaw: Number(yaw) || VIEW.yaw };
}

function MenuScene({ onReady }: { onReady: () => void }) {
  const view = useMemo(readView, []);
  const season = useSettings((s) => s.season);
  const { group, manager } = useChunkWorld(view.seed, "procedural");
  const rig = useRef<THREE.Group>(null);
  const ready = useRef(0);
  const sun = useMemo(() => {
    // Keep the sun to the side-front of the view so slopes and trees cast long, readable shadows.
    const a = view.yaw + 0.9;
    return new THREE.Vector3(Math.cos(a) * 0.62, 0.48, Math.sin(a) * 0.62).normalize();
  }, [view.yaw]);

  const eye = useMemo(() => {
    const t = manager.generator.terrain;
    let top = 0;
    for (let dx = -8; dx <= 8; dx += 2) for (let dz = -8; dz <= 8; dz += 2) top = Math.max(top, t.heightAt(view.x + dx, view.z + dz));
    return new THREE.Vector3(view.x + 0.5, top + 12, view.z + 0.5);
  }, [manager, view]);

  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const cam = state.camera;
    const yaw = view.yaw + Math.sin(t * SWEEP_SPEED) * SWEEP;
    const pitch = -0.13 + Math.sin(t * 0.05) * 0.012;
    cam.position.set(eye.x, eye.y + Math.sin(t * 0.07) * 0.25, eye.z);
    look.set(eye.x + Math.cos(yaw) * Math.cos(pitch), cam.position.y + Math.sin(pitch), eye.z + Math.sin(yaw) * Math.cos(pitch));
    cam.lookAt(look);
    cam.updateMatrixWorld();

    const r = rig.current;
    if (r) {
      r.position.copy(cam.position);
      r.quaternion.copy(cam.quaternion);
    }

    manager.update(eye.x, eye.z, MENU_RADIUS, 10);
    if (ready.current === 0 && manager.readyFraction(eye.x, eye.z, 6) >= 1) ready.current = 1;
    else if (ready.current === 1) {
      ready.current = 2;
      onReady();
    }
  });

  return (
    <>
      <WorldEnvironment
        renderRadius={radius}
        shadowsEnabled={shadows}
        water
        season={season}
        fog={SEASONS[season].fogRange}
        sunDirection={sun}
        skyClouds={false}
        shadowExtent={80}
        shadowAhead={55}
      />
      <primitive object={group} />
      <VoxelClouds height={eye.y + 46} />
      <HangingLanterns rig={rig} />
      <SeasonalParticles season={season} />
      <VegetationDetail
        terrainHeightAt={(x, z) => manager.generator.terrain.heightAt(x, z)}
        center={[view.x, view.z]}
        season={season}
      />
      <VoxelCreatures
        terrainHeightAt={(x, z) => manager.generator.terrain.heightAt(x, z)}
        center={[view.x, view.z]}
      />
      <VoxelVillage
        terrainHeightAt={(x, z) => manager.generator.terrain.heightAt(x, z)}
        center={[view.x - 22, view.z - 20]}
        season={season}
      />
    </>
  );
}

/** Live voxel panorama behind the main menu, with hanging lanterns in the foreground. Client-only. */
export default function MenuBackground() {
  const [ready, setReady] = useState(false);
  const season = useSettings((s) => s.season);

  // Season-tuned post-processing parameters
  const pp = useMemo(() => {
    if (season === "spring")  return { bloomIntensity: 1.1,  bloomThreshold: 0.9,  vigDark: 0.5,  vigOffset: 0.28 };
    if (season === "summer")  return { bloomIntensity: 1.4,  bloomThreshold: 0.85, vigDark: 0.42, vigOffset: 0.3  };
    if (season === "autumn")  return { bloomIntensity: 1.05, bloomThreshold: 0.88, vigDark: 0.58, vigOffset: 0.3  };
    /* winter */               return { bloomIntensity: 0.9,  bloomThreshold: 0.95, vigDark: 0.65, vigOffset: 0.26 };
  }, [season]);

  return (
    <div
      className={cn("absolute inset-0 transition-opacity duration-[1800ms] ease-out", ready ? "opacity-100" : "opacity-0")}
      data-scene-ready={ready ? "" : undefined}
      aria-hidden
    >
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ fov: 52, near: 0.05, far: 1400, position: [0, 70, 0] }}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <MenuScene onReady={() => setReady(true)} />
        <EffectComposer multisampling={4}>
          <Bloom
            mipmapBlur
            luminanceThreshold={pp.bloomThreshold}
            luminanceSmoothing={0.22}
            intensity={pp.bloomIntensity}
            radius={0.72}
          />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Vignette offset={pp.vigOffset} darkness={pp.vigDark} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
