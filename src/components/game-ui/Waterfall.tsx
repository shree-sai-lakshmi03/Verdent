import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

interface WaterfallProps {
  top: [number, number, number];
  height: number;
  width?: number;
  depth?: number;
}

/**
 * Procedural volumetric, cascading realistic waterfall with:
 * 1. Crest overflow roll-off (horizontal curved spill before falling).
 * 2. Multi-layered 3D volume curtain with parallax cascading foam streaks, caustic distortion & turbulent refraction.
 * 3. Churning impact foam surface with radial ripples, frothing wave rings & caustic brightness.
 * 4. Dense aerosol mist particles & animated water splashes that burst upward at the impact zone.
 * 5. Audio-visual presence: warm light refraction and atmospheric voxel depth.
 */
export function Waterfall({ top, height, width = 4, depth = 1.2 }: WaterfallProps) {
  const timeUniform = useMemo(() => ({ value: 0 }), []);
  const mistInstancedRef = useRef<THREE.InstancedMesh>(null);
  const splashInstancedRef = useRef<THREE.InstancedMesh>(null);

  // 1. Cascading Water Flow Shader (Vertical Volumetric Torrent)
  const cascadeShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: timeUniform,
        uDeepColor: { value: new THREE.Color("#1f679e") },
        uMidColor: { value: new THREE.Color("#489fe0") },
        uFoamColor: { value: new THREE.Color("#f1f9ff") },
        uSunColor: { value: new THREE.Color("#e0f4ff") },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        varying float vFlowSpeed;

        // Simplex-style pseudo noise
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vUv = uv;
          vNormal = normal;

          vec3 pos = position;
          // Turbulent displacement along the depth/face of the waterfall sheet
          float fallProgress = 1.0 - uv.y; // 0 at top, 1 at bottom
          float speed = 5.0 + fallProgress * 4.0;
          vFlowSpeed = speed;

          // Natural undulating ripple as water free-falls
          float wobble = sin(uv.y * 14.0 - uTime * speed + uv.x * 6.0) * 0.12 * fallProgress;
          wobble += sin(uv.x * 18.0 + uTime * 3.0) * 0.05 * fallProgress;
          pos.z += wobble;

          // Slight outward bell spread near the bottom
          pos.x += (uv.x - 0.5) * fallProgress * 0.25;

          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uMidColor;
        uniform vec3 uFoamColor;
        uniform vec3 uSunColor;

        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        varying float vFlowSpeed;

        // Noise functions for turbulent water streaks
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          float t = uTime;
          float y = vUv.y;
          float x = vUv.x;

          // Parallax dual-frequency flow coords
          vec2 flowCoord1 = vec2(x * 12.0, y * 3.5 - t * 4.6);
          vec2 flowCoord2 = vec2(x * 20.0 + sin(y * 8.0), y * 6.0 - t * 6.2);
          vec2 sprayCoord = vec2(x * 32.0, y * 8.0 - t * 8.0);

          float n1 = noise(flowCoord1);
          float n2 = noise(flowCoord2);
          float n3 = noise(sprayCoord);

          // Combining layered streaks & turbulence
          float streakPattern = n1 * 0.5 + n2 * 0.35 + n3 * 0.15;

          // Edges are frothy, white water with aeration
          float edgeDist = abs(x - 0.5) * 2.0; // 0 in center, 1 at sides
          float edgeFoam = smoothstep(0.65, 0.98, edgeDist + n2 * 0.3);

          // Top lip crest foam + Bottom heavy churning foam
          float crestFoam = smoothstep(0.92, 1.0, y) * 0.7;
          float baseChurn = smoothstep(0.25, 0.0, y) * (0.6 + 0.4 * n1);

          float foamDensity = clamp(
            pow(streakPattern, 2.0) * 1.5 + edgeFoam * 1.2 + crestFoam + baseChurn,
            0.0,
            1.0
          );

          // Depth-blended translucent water color
          vec3 waterCol = mix(uDeepColor, uMidColor, smoothstep(0.2, 0.8, streakPattern));
          waterCol = mix(waterCol, uFoamColor, smoothstep(0.45, 0.85, foamDensity));

          // Specular sunlight glint
          float glint = pow(n3, 4.0) * (0.3 + 0.7 * sin(y * 20.0 - t * 10.0));
          vec3 finalColor = waterCol + uSunColor * glint * 0.4;

          // Dynamic transparency: clear water with frothy opaque foam filaments
          float alpha = mix(0.72, 0.96, foamDensity);
          // Soft bottom and side fade
          alpha *= smoothstep(0.0, 0.05, y);

          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
    });
  }, [timeUniform]);

  // 2. Churning Bottom Impact Pool Shader (Radial waves & bubbling frothing foam)
  const impactPoolMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: timeUniform,
        uDeepWater: { value: new THREE.Color("#185382") },
        uFoam: { value: new THREE.Color("#edf6fc") },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Expanding ripple oscillation
          float dist = length(uv - vec2(0.5, 0.2));
          pos.z += sin(dist * 18.0 - uTime * 6.0) * 0.08 * (1.0 - smoothstep(0.0, 0.6, dist));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepWater;
        uniform vec3 uFoam;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 center = vec2(0.5, 0.25);
          float d = length(vUv - center);

          // Expanding churning rings
          float ring = sin(d * 24.0 - uTime * 7.0);
          float churnNoise = hash(floor(vUv * 28.0 + uTime * 4.0));
          float bubbleMask = smoothstep(0.2, 0.8, ring * 0.5 + churnNoise * 0.5);

          // Dense foam right under the fall entry
          float coreFoam = smoothstep(0.45, 0.05, d);
          float totalFoam = clamp(coreFoam + bubbleMask * (1.0 - d * 1.8), 0.0, 1.0);

          vec3 col = mix(uDeepWater, uFoam, totalFoam);
          float alpha = mix(0.35, 0.92, totalFoam) * (1.0 - smoothstep(0.35, 0.5, d));

          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, [timeUniform]);

  // 3. Splash particles simulation data
  const splashCount = 70;
  const splashes = useMemo(() => {
    const list = [];
    for (let i = 0; i < splashCount; i++) {
      list.push({
        x: (Math.random() - 0.5) * (width * 0.9),
        y: Math.random() * 0.5,
        z: (Math.random() - 0.2) * (depth * 2.2),
        vx: (Math.random() - 0.5) * 1.8,
        vy: 2.5 + Math.random() * 4.5,
        vz: 0.8 + Math.random() * 2.2,
        scale: 0.12 + Math.random() * 0.18,
        rot: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 8.0,
      });
    }
    return list;
  }, [width, depth]);

  // 4. Soft Billowing Mist Vapour data
  const mistCount = 35;
  const mists = useMemo(() => {
    const list = [];
    for (let i = 0; i < mistCount; i++) {
      list.push({
        x: (Math.random() - 0.5) * (width * 1.2),
        y: Math.random() * 3.5,
        z: 0.5 + Math.random() * 2.5,
        baseScale: 0.7 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 0.8,
      });
    }
    return list;
  }, [width]);

  const splashMat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: "#f0f8ff",
      roughness: 0.3,
      transparent: true,
      opacity: 0.88,
    });
  }, []);

  const mistMat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: "#d8eeff",
      roughness: 1.0,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    timeUniform.value = state.clock.elapsedTime;
    const t = state.clock.elapsedTime;

    // Animate upward bursting droplet splashes
    if (splashInstancedRef.current) {
      for (let i = 0; i < splashCount; i++) {
        const s = splashes[i]!;
        s.y += s.vy * dt;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        s.vy -= 14.0 * dt; // Strong gravity
        s.rot += s.rotSpeed * dt;

        // Reset droplet when hits surface or drops
        if (s.y <= 0) {
          s.x = (Math.random() - 0.5) * (width * 0.9);
          s.y = 0.05 + Math.random() * 0.2;
          s.z = (Math.random() - 0.2) * (depth * 2.0);
          s.vx = (Math.random() - 0.5) * 1.8;
          s.vy = 2.5 + Math.random() * 4.5;
          s.vz = 0.6 + Math.random() * 2.0;
        }

        dummy.position.set(top[0] + s.x, top[1] - height + s.y, top[2] + s.z);
        const currentScale = Math.max(0.01, s.scale * (1.0 - (s.y / 5.0) * 0.3));
        dummy.scale.set(currentScale, currentScale * 1.4, currentScale);
        dummy.rotation.set(s.rot, s.rot * 0.7, 0);
        dummy.updateMatrix();
        splashInstancedRef.current.setMatrixAt(i, dummy.matrix);
      }
      splashInstancedRef.current.instanceMatrix.needsUpdate = true;
    }

    // Animate floating billowing mist vapour at the base
    if (mistInstancedRef.current) {
      for (let i = 0; i < mistCount; i++) {
        const m = mists[i]!;
        const life = ((t * m.speed + m.phase) % 4.0) / 4.0; // 0..1
        const yPos = life * 3.8;
        const driftX = Math.sin(t * 1.2 + m.phase) * 0.6;
        const driftZ = life * 2.2;
        const sc = m.baseScale * (0.6 + life * 1.2);

        dummy.position.set(top[0] + m.x + driftX, top[1] - height + yPos + 0.3, top[2] + m.z + driftZ);
        dummy.scale.set(sc, sc * 0.7, sc);
        dummy.rotation.set(0, t * 0.2 + m.phase, 0);
        dummy.updateMatrix();
        mistInstancedRef.current.setMatrixAt(i, dummy.matrix);
      }
      mistInstancedRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 1. Curved Crest Lip (Water rolls over the edge naturally) */}
      <mesh
        position={[top[0], top[1] + 0.2, top[2] - depth * 0.5]}
        rotation-x={-Math.PI / 2.3}
        material={cascadeShaderMaterial}
      >
        <planeGeometry args={[width, depth * 1.4, 16, 8]} />
      </mesh>

      {/* 2. Main Vertical Cascading Torrent Sheet (Outer Front Layer) */}
      <mesh
        position={[top[0], top[1] - height / 2, top[2] + 0.12]}
        material={cascadeShaderMaterial}
      >
        <planeGeometry args={[width, height, 20, 32]} />
      </mesh>

      {/* 3. Volumetric Core Layer (Inner turbulent layer with depth displacement) */}
      <mesh
        position={[top[0], top[1] - height / 2, top[2] - depth * 0.45]}
        material={cascadeShaderMaterial}
      >
        <planeGeometry args={[width * 0.92, height, 16, 24]} />
      </mesh>

      {/* 4. Waterfall Side Flanks (Angled water spray walls for volumetric 3D body) */}
      <mesh
        position={[top[0] - width / 2 + 0.1, top[1] - height / 2, top[2] - depth * 0.2]}
        rotation-y={Math.PI / 2.4}
        material={cascadeShaderMaterial}
      >
        <planeGeometry args={[depth * 1.2, height, 8, 20]} />
      </mesh>
      <mesh
        position={[top[0] + width / 2 - 0.1, top[1] - height / 2, top[2] - depth * 0.2]}
        rotation-y={-Math.PI / 2.4}
        material={cascadeShaderMaterial}
      >
        <planeGeometry args={[depth * 1.2, height, 8, 20]} />
      </mesh>

      {/* 5. Churning Bottom Impact Basin & Radial Froth */}
      <mesh
        position={[top[0], top[1] - height + 0.1, top[2] + depth * 0.8]}
        rotation-x={-Math.PI / 2}
        material={impactPoolMaterial}
      >
        <planeGeometry args={[width * 1.7, depth * 3.8, 24, 24]} />
      </mesh>

      {/* 6. Realistic Splashing Water Droplets (Upward Geysers) */}
      <instancedMesh
        ref={splashInstancedRef}
        args={[new THREE.DodecahedronGeometry(0.35), splashMat, splashCount]}
      />

      {/* 7. Billowing Volumetric Mist Cloud at Base */}
      <instancedMesh
        ref={mistInstancedRef}
        args={[new THREE.SphereGeometry(0.7, 7, 7), mistMat, mistCount]}
      />

      {/* Ambient Waterfall Glow */}
      <pointLight
        position={[top[0], top[1] - height + 1.2, top[2] + 1.5]}
        color="#aae0ff"
        intensity={1.8}
        distance={14}
      />
    </group>
  );
}
