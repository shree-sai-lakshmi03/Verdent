import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { SCENE } from "@/game/rendering/Palette";
import { glowTexture, pixelTexture } from "./pixelTexture";

/**
 * Voxel hanging lanterns modelled after the classic block-game lantern: a 6×7×6 px iron
 * cage around a glowing core, a 4×2×4 px cap, a hook and a chain of alternating links.
 * They live in camera space (inside `rig`) so the composition holds at any aspect ratio.
 * Geometry is authored in 1/16-block "pixels".
 */

interface LanternSpec {
  /** Horizontal position as a fraction of the half view width (-1 left … 1 right). */
  fx: number;
  /** Vertical centre of the lantern as a fraction of the half view height. */
  fy: number;
  depth: number;
  /** Block size in world units: 1 px = scale / 16. */
  scale: number;
  light: boolean;
  phase: number;
}

const LANTERNS: LanternSpec[] = [
  { fx: 0.66, fy: 0.2, depth: 2.6, scale: 0.86, light: true, phase: 0 }, // hero lantern, upper right
  { fx: 0.24, fy: 0.5, depth: 5.2, scale: 0.86, light: true, phase: 1.7 },
  { fx: 0.95, fy: -0.08, depth: 7.5, scale: 0.86, light: false, phase: 3.1 },
  { fx: -0.08, fy: 0.74, depth: 9.5, scale: 0.86, light: false, phase: 4.4 },
];

const LINK_PITCH = 2.6; // px between chain links
const CHAIN_TOP_PX = 11.6; // where the chain leaves the hook
const CORE_Y = 3.5;

const FLICKER = (t: number, p: number) => 1 + Math.sin(t * 11.3 + p) * 0.035 + Math.sin(t * 6.1 + p * 2.3) * 0.045 + Math.sin(t * 23.7 + p) * 0.02;

function useLanternMaterials() {
  return useMemo(() => {
    const iron = pixelTexture(8, 8, (x, y, rand) => {
      const edge = x === 0 || y === 0 || x === 7 || y === 7;
      const r = rand();
      if (edge && r < 0.5) return [86, 88, 96];
      if (r < 0.15) return [34, 35, 40];
      return [52 + r * 12, 54 + r * 12, 62 + r * 12];
    }, 11);
    const core = pixelTexture(8, 10, (x, y, rand) => {
      const edge = x === 0 || x === 7 || y === 0 || y === 9;
      const cx = Math.abs(x - 3.5);
      const cy = Math.abs(y - 5);
      if (edge) return rand() < 0.5 ? [214, 112, 34] : [236, 140, 44];
      if (cx < 1.6 && cy < 2.2) return [255, 248, 214];
      if (rand() < 0.16) return [244, 164, 58];
      return [255, 214, 120];
    }, 23);
    const ironMat = new THREE.MeshStandardMaterial({ map: iron, metalness: 0.55, roughness: 0.48 });
    const chainMat = new THREE.MeshStandardMaterial({ color: "#5a5e68", metalness: 0.7, roughness: 0.42, flatShading: true });
    const glow = glowTexture();
    return { iron, core, glow, ironMat, chainMat };
  }, []);
}

type Materials = ReturnType<typeof useLanternMaterials>;

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const GEO = {
  plate: box(6, 1, 6),
  post: box(1, 5, 1),
  core: box(4.6, 5, 4.6),
  cap: box(4, 2, 4),
  hookPost: box(0.8, 2.2, 0.8),
  hookBar: box(3.2, 0.8, 0.8),
  // Squared-off ring reads as a voxel chain link.
  link: new THREE.TorusGeometry(1, 0.34, 4, 8).scale(1, 1.45, 1),
};

interface LanternProps {
  spec: LanternSpec;
  halfW: (d: number) => number;
  halfH: (d: number) => number;
  mats: Materials;
}

function Lantern({ spec, halfW, halfH, mats }: LanternProps) {
  const pivot = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const chain = useRef<THREE.InstancedMesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const halo = useRef<THREE.Sprite>(null);

  const px = spec.scale / 16;
  const topY = halfH(spec.depth) * 1.08 + 0.2;
  const lanternY = halfH(spec.depth) * spec.fy;
  // Distance (in px) from the pivot above the frame down to the lantern's base.
  const dropPx = (topY - lanternY) / px + CORE_Y;
  const linkCount = Math.max(2, Math.ceil((dropPx - CHAIN_TOP_PX) / LINK_PITCH) + 1);

  const coreMat = useMemo(() => new THREE.MeshBasicMaterial({ map: mats.core, color: new THREE.Color(2.4, 2.05, 1.6) }), [mats.core]);
  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: mats.glow,
        color: new THREE.Color(SCENE.lantern).multiplyScalar(1.4),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [mats.glow],
  );
  useEffect(
    () => () => {
      coreMat.dispose();
      haloMat.dispose();
    },
    [coreMat, haloMat],
  );

  useLayoutEffect(() => {
    const mesh = chain.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const pos = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < linkCount; i++) {
      pos.set(0, -dropPx + CHAIN_TOP_PX + i * LINK_PITCH, 0);
      if (i % 2) q.copy(turn);
      else q.identity();
      m.compose(pos, q, one);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [linkCount, dropPx]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const p = spec.phase;
    if (pivot.current) {
      pivot.current.rotation.z = Math.sin(t * 0.55 + p) * 0.018;
      pivot.current.rotation.x = Math.sin(t * 0.43 + p * 1.7) * 0.012;
    }
    if (body.current) body.current.rotation.y = 0.55 + Math.sin(t * 0.3 + p) * 0.08;
    const f = FLICKER(t, p);
    coreMat.color.setRGB(2.4 * f, 2.05 * f, 1.6 * f);
    if (light.current) light.current.intensity = (spec.depth < 4 ? 2.4 : 3.2) * f;
    if (halo.current) haloMat.opacity = 0.5 * (0.9 + (f - 1) * 2.5);
  });

  return (
    <group ref={pivot} position={[halfW(spec.depth) * spec.fx, topY, -spec.depth]}>
      <group scale={px}>
        <instancedMesh ref={chain} args={[GEO.link, mats.chainMat, linkCount]} frustumCulled={false} />
        <group ref={body} position={[0, -dropPx, 0]}>
          <mesh geometry={GEO.plate} material={mats.ironMat} position={[0, 0.5, 0]} />
          <mesh geometry={GEO.plate} material={mats.ironMat} position={[0, 6.5, 0]} />
          {[
            [-2.5, -2.5],
            [2.5, -2.5],
            [-2.5, 2.5],
            [2.5, 2.5],
          ].map(([x, z]) => (
            <mesh key={`${x},${z}`} geometry={GEO.post} material={mats.ironMat} position={[x!, CORE_Y, z!]} />
          ))}
          <mesh geometry={GEO.core} material={coreMat} position={[0, CORE_Y, 0]} />
          <mesh geometry={GEO.cap} material={mats.ironMat} position={[0, 8, 0]} />
          <mesh geometry={GEO.hookPost} material={mats.ironMat} position={[-1.2, 10.1, 0]} />
          <mesh geometry={GEO.hookPost} material={mats.ironMat} position={[1.2, 10.1, 0]} />
          <mesh geometry={GEO.hookBar} material={mats.ironMat} position={[0, 11.2, 0]} />
          <sprite ref={halo} material={haloMat} position={[0, CORE_Y, 0]} scale={[30, 30, 1]} />
          {spec.light && (
            <pointLight
              ref={light}
              color={SCENE.lantern}
              position={[0, CORE_Y, 6]}
              distance={spec.depth < 4 ? 3.5 : 6}
              decay={2}
              intensity={2.4}
            />
          )}
        </group>
      </group>
    </group>
  );
}

/** Warm motes drifting upward around the hero lantern. */
function Motes({ center }: { center: THREE.Vector3 }) {
  const COUNT = 46;
  const points = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: COUNT }, (_, i): [number, number, number] => [Math.sin(i * 12.9898) * 0.5 + 0.5, Math.sin(i * 78.233) * 0.5 + 0.5, Math.sin(i * 39.425) * 0.5 + 0.5]), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        map: glowTexture(32),
        color: new THREE.Color(SCENE.lanternCore).multiplyScalar(1.6),
        size: 0.035,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.map?.dispose();
      mat.dispose();
    },
    [geo, mat],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const arr = geo.attributes["position"]!.array as Float32Array;
    for (let i = 0; i < COUNT; i++) {
      const [a, b, c] = seeds[i]!;
      const rise = (t * (0.025 + a * 0.03) + b) % 1;
      arr[i * 3] = center.x + (a - 0.5) * 1.8 + Math.sin(t * 0.4 + i) * 0.08;
      arr[i * 3 + 1] = center.y - 0.7 + rise * 1.6;
      arr[i * 3 + 2] = center.z + (c - 0.5) * 1.2;
    }
    geo.attributes["position"]!.needsUpdate = true;
    mat.opacity = 0.6 + Math.sin(t * 0.8) * 0.1;
  });

  return <points ref={points} geometry={geo} material={mat} frustumCulled={false} />;
}

/** Camera-space lantern rig. The parent stepper copies the camera transform into `rig`. */
export function HangingLanterns({ rig }: { rig: RefObject<THREE.Group | null> }) {
  const mats = useLanternMaterials();
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const aspect = size.width / Math.max(1, size.height);
  const halfH = (d: number) => d * tanHalf;
  const halfW = (d: number) => d * tanHalf * aspect;

  useEffect(
    () => () => {
      mats.iron.dispose();
      mats.core.dispose();
      mats.glow.dispose();
      mats.ironMat.dispose();
      mats.chainMat.dispose();
    },
    [mats],
  );

  const hero = LANTERNS[0]!;
  const heroCenter = new THREE.Vector3(halfW(hero.depth) * hero.fx, halfH(hero.depth) * hero.fy, -hero.depth);

  return (
    <group ref={rig}>
      {LANTERNS.map((spec, i) => (
        <Lantern key={i} spec={spec} halfW={halfW} halfH={halfH} mats={mats} />
      ))}
      <Motes center={heroCenter} />
    </group>
  );
}
