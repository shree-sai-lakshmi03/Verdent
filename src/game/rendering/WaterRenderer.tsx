import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { WATER_SURFACE_Y } from "@/game/engine/GameConfig";
import { SCENE } from "./Palette";

/**
 * Phase 1 water: a single translucent sea-level sheet that follows the camera.
 * Animated, bounded water arrives in Phase 5.
 */
export function WaterRenderer() {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!mesh.current) return;
    mesh.current.position.set(Math.round(state.camera.position.x), WATER_SURFACE_Y, Math.round(state.camera.position.z));
  });
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} receiveShadow renderOrder={1}>
      <planeGeometry args={[1600, 1600]} />
      <meshStandardMaterial
        color={SCENE.water}
        transparent
        opacity={0.78}
        roughness={0.12}
        metalness={0.05}
        depthWrite={false}
      />
    </mesh>
  );
}
