import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SCENE } from "@/game/rendering/Palette";
import { createNoise2D } from "@/utils/noise";

const CELL = 12; // blocks per cloud cell (classic 12×4×12 puffs)
const THICK = 4;
const GRID = 56;
const PERIOD = CELL * GRID;
const DRIFT = 0.9; // blocks per second

/** One tile of flat, blocky clouds with shared faces culled. */
function buildCloudGeometry(seed: number): THREE.BufferGeometry {
  const noise = createNoise2D(seed);
  const filled = (x: number, z: number) => {
    const gx = ((x % GRID) + GRID) % GRID;
    const gz = ((z % GRID) + GRID) % GRID;
    // Sample on a torus so the tile wraps seamlessly.
    const a = (gx / GRID) * Math.PI * 2;
    const b = (gz / GRID) * Math.PI * 2;
    const n = noise(Math.cos(a) * 2.2 + Math.cos(b) * 0.7, Math.sin(a) * 2.2 + Math.sin(b) * 2.4) * 0.7 + noise(gx * 0.31, gz * 0.31) * 0.3;
    return n > 0.28;
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const quad = (o: number[], u: number[], v: number[], n: number[]) => {
    const p = [o, [o[0]! + u[0]!, o[1]! + u[1]!, o[2]! + u[2]!], [o[0]! + u[0]! + v[0]!, o[1]! + u[1]! + v[1]!, o[2]! + u[2]! + v[2]!], [o[0]! + v[0]!, o[1]! + v[1]!, o[2]! + v[2]!]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(...p[i]!);
      nor.push(...n);
    }
  };
  for (let z = 0; z < GRID; z++) {
    for (let x = 0; x < GRID; x++) {
      if (!filled(x, z)) continue;
      const X = x * CELL;
      const Z = z * CELL;
      quad([X, THICK, Z], [0, 0, CELL], [CELL, 0, 0], [0, 1, 0]);
      quad([X, 0, Z], [CELL, 0, 0], [0, 0, CELL], [0, -1, 0]);
      if (!filled(x + 1, z)) quad([X + CELL, 0, Z], [0, THICK, 0], [0, 0, CELL], [1, 0, 0]);
      if (!filled(x - 1, z)) quad([X, 0, Z], [0, 0, CELL], [0, THICK, 0], [-1, 0, 0]);
      if (!filled(x, z + 1)) quad([X, 0, Z + CELL], [CELL, 0, 0], [0, THICK, 0], [0, 0, 1]);
      if (!filled(x, z - 1)) quad([X, 0, Z], [0, THICK, 0], [CELL, 0, 0], [0, 0, -1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  return g;
}

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vNormal = normal;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform float uFar;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    float lit = vNormal.y > 0.5 ? 1.0 : vNormal.y < -0.5 ? 0.78 : (abs(vNormal.x) > 0.5 ? 0.9 : 0.86);
    vec3 col = mix(vec3(0.96, 0.97, 1.0), uSun, 0.12) * lit;
    float d = length(vWorld.xz - cameraPosition.xz);
    float fade = 1.0 - smoothstep(uFar * 0.35, uFar, d);
    col = mix(uHorizon, col, 0.35 + 0.65 * fade);
    gl_FragColor = vec4(col, 0.82 * fade);
    #include <colorspace_fragment>
  }
`;

/** Slowly drifting 3D block clouds high above the panorama. */
export function VoxelClouds({ height, seed = 4242 }: { height: number; seed?: number }) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => buildCloudGeometry(seed), [seed]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uHorizon: { value: new THREE.Color(SCENE.skyHorizon) },
          uSun: { value: new THREE.Color(SCENE.sunColor) },
          uFar: { value: 520 },
        },
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const cam = state.camera.position;
    const offset = (state.clock.elapsedTime * DRIFT) % PERIOD;
    const baseX = Math.floor(cam.x / PERIOD) * PERIOD - PERIOD + offset;
    const baseZ = Math.floor(cam.z / PERIOD) * PERIOD - PERIOD;
    g.position.set(baseX, height, baseZ);
  });

  const tiles: [number, number][] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tiles.push([i * PERIOD, j * PERIOD]);

  return (
    <group ref={group}>
      {tiles.map(([x, z]) => (
        <mesh key={`${x},${z}`} geometry={geometry} material={material} position={[x, 0, z]} renderOrder={2} frustumCulled={false} />
      ))}
    </group>
  );
}
