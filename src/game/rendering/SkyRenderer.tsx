import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SCENE } from "./Palette";

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;
  uniform float uClouds;
  varying vec3 vDir;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.6, h));
    col = mix(col, uGround, smoothstep(0.0, -0.2, h));

    float sd = clamp(dot(d, normalize(uSunDir)), 0.0, 1.0);
    float s2 = sd * sd; float s4 = s2 * s2; float s8 = s4 * s4; float s64 = s8 * s8 * s8 * s8 * s8 * s8 * s8 * s8;
    col += uSunColor * (s8 * 0.18 + s64 * 0.35);
    col = mix(col, uSunColor * 1.6, smoothstep(0.9982, 0.9991, sd));

    // Blocky drifting cloud layer projected onto a plane overhead.
    if (uClouds > 0.5 && h > 0.015) {
      vec2 uv = d.xz / h * 1.8 + vec2(uTime * 0.012, uTime * 0.004);
      vec2 cell = floor(uv * 5.0) / 5.0;
      float n = vnoise(cell * 1.2) * 0.62 + vnoise(cell * 2.7 + 7.1) * 0.28 + vnoise(cell * 6.3 + 3.3) * 0.1;
      float c = smoothstep(0.56, 0.6, n) * smoothstep(0.015, 0.22, h);
      vec3 cloud = mix(uHorizon, vec3(1.0, 0.99, 0.96), 0.7) + uSunColor * s8 * 0.15;
      col = mix(col, cloud, c * 0.88);
    }

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface SkyRendererProps {
  sunDirection?: THREE.Vector3;
  clouds?: boolean;
  zenithColor?: string;
  horizonColor?: string;
  groundColor?: string;
  sunColor?: string;
}

/** Gradient sky dome with sun glow and optional flat block clouds. Follows the camera. */
export function SkyRenderer({
  sunDirection = SCENE.sunDirection,
  clouds = true,
  zenithColor = SCENE.skyZenith,
  horizonColor = SCENE.skyHorizon,
  groundColor = SCENE.skyGround,
  sunColor = SCENE.sunColor,
}: SkyRendererProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uZenith: { value: new THREE.Color(zenithColor) },
          uHorizon: { value: new THREE.Color(horizonColor) },
          uGround: { value: new THREE.Color(groundColor) },
          uSunColor: { value: new THREE.Color(sunColor) },
          uSunDir: { value: sunDirection.clone() },
          uClouds: { value: clouds ? 1 : 0 },
          uTime: { value: 0 },
        },
      }),
    [zenithColor, horizonColor, groundColor, sunColor, sunDirection, clouds],
  );

  useEffect(() => {
    material.uniforms["uZenith"]!.value.set(zenithColor);
    material.uniforms["uHorizon"]!.value.set(horizonColor);
    material.uniforms["uGround"]!.value.set(groundColor);
    material.uniforms["uSunColor"]!.value.set(sunColor);
    material.uniforms["uSunDir"]!.value.copy(sunDirection);
    material.uniforms["uClouds"]!.value = clouds ? 1 : 0;
  }, [material, zenithColor, horizonColor, groundColor, sunColor, sunDirection, clouds]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    if (!mesh.current) return;
    mesh.current.position.copy(state.camera.position);
    material.uniforms["uTime"]!.value = state.clock.elapsedTime;
  });

  return (
    <mesh ref={mesh} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[600, 32, 16]} />
    </mesh>
  );
}
