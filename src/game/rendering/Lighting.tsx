import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { SCENE } from "./Palette";

interface LightingProps {
  shadowsEnabled: () => boolean;
  /** Direction the sunlight comes from (normalised). Defaults to the shared palette sun. */
  sunDirection?: THREE.Vector3 | undefined;
  sunColor?: string | undefined;
  sunIntensity?: number | undefined;
  hemiSky?: string | undefined;
  hemiGround?: string | undefined;
  hemiIntensity?: number | undefined;
  /** Half-size of the shadow frustum in blocks. */
  shadowExtent?: number | undefined;
  /** Centre the shadow frustum this many blocks ahead of the camera (useful for fixed panoramas). */
  shadowAhead?: number | undefined;
}

const forward = new THREE.Vector3();

/** Hemisphere fill + warm sun whose shadow frustum follows the camera. */
export function Lighting({
  shadowsEnabled,
  sunDirection = SCENE.sunDirection,
  sunColor = SCENE.sunColor,
  sunIntensity = SCENE.sunIntensity,
  hemiSky = SCENE.hemiSky,
  hemiGround = SCENE.hemiGround,
  hemiIntensity = SCENE.hemiIntensity,
  shadowExtent = 64,
  shadowAhead = 0,
}: LightingProps) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);

  useEffect(() => {
    if (hemi.current) {
      hemi.current.color.set(hemiSky);
      hemi.current.groundColor.set(hemiGround);
      hemi.current.intensity = hemiIntensity;
    }
  }, [hemiSky, hemiGround, hemiIntensity]);

  useEffect(() => {
    if (sun.current) {
      sun.current.color.set(sunColor);
      sun.current.intensity = sunIntensity;
    }
  }, [sunColor, sunIntensity]);

  useEffect(() => {
    const light = sun.current;
    if (!light) return;
    const cam = light.shadow.camera;
    cam.left = -shadowExtent;
    cam.right = shadowExtent;
    cam.top = shadowExtent;
    cam.bottom = -shadowExtent;
    cam.near = 1;
    cam.far = 500;
    cam.updateProjectionMatrix();
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.05;
    light.shadow.radius = 3;
  }, [shadowExtent]);

  useFrame((state) => {
    const light = sun.current;
    if (!light) return;
    const p = state.camera.position;
    let cx = p.x;
    let cz = p.z;
    if (shadowAhead) {
      state.camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      cx += forward.x * shadowAhead;
      cz += forward.z * shadowAhead;
    }
    // Snap the shadow origin to reduce shimmering as the camera moves.
    const sx = Math.round(cx / 4) * 4;
    const sz = Math.round(cz / 4) * 4;
    const sy = Math.round(p.y / 4) * 4;
    light.target.position.set(sx, sy - 10, sz);
    light.position.set(sx, sy - 10, sz).addScaledVector(sunDirection, 200);
    light.target.updateMatrixWorld();
    const want = shadowsEnabled();
    if (light.castShadow !== want) light.castShadow = want;
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={[hemiSky, hemiGround, hemiIntensity]} />
      <directionalLight ref={sun} color={sunColor} intensity={sunIntensity} castShadow />
    </>
  );
}
