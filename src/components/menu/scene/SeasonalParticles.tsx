import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { SEASONS, type Season } from "@/types/seasons";

interface SeasonalParticlesProps {
  season: Season;
  count?: number;
  area?: number;
  height?: number;
}

/**
 * 3D Atmospheric Environmental Particles — season-tuned physics:
 *
 * Spring:   Soft sakura petals with fluttering tumble & gentle drift (pink, lilac, white)
 * Summer:   Sparse bright pollen & dandelion wisps floating upward
 * Autumn:   Heavy golden & amber leaves with realistic tumbling fall arc
 * Winter:   Dense hexagonal snowflakes drifting with slow diagonal sway
 */
export function SeasonalParticles({ season, count, area = 44, height = 28 }: SeasonalParticlesProps) {
  const theme = SEASONS[season];
  const actualCount = count ?? theme.petalCount;
  const meshRef = useRef<THREE.InstancedMesh>(null);

  // Per-particle state with richer physics
  const particles = useMemo(() => {
    const data = [];
    for (let i = 0; i < actualCount; i++) {
      const isSummer = season === "summer";
      data.push({
        x: (Math.random() - 0.5) * area,
        y: Math.random() * height,
        z: (Math.random() - 0.5) * area,
        // Summer pollen rises slightly; others fall
        vx: (Math.random() - 0.5) * (isSummer ? 0.3 : 0.5),
        vy: isSummer
          ? -(0.05 + Math.random() * 0.08)   // upward
          : (0.25 + Math.random() * (season === "winter" ? 0.6 : 0.45)),
        vz: (Math.random() - 0.5) * (isSummer ? 0.3 : 0.4),
        // Rotation axes
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        // Spin speeds — faster for autumn leaves, slower for snowflakes
        rotSpeedX: (Math.random() - 0.5) * (season === "autumn" ? 3.5 : season === "winter" ? 0.4 : 2.0),
        rotSpeedY: (Math.random() - 0.5) * (season === "autumn" ? 4.0 : season === "winter" ? 0.3 : 2.5),
        rotSpeedZ: (Math.random() - 0.5) * 1.5,
        // Visual size
        scale: season === "winter"
          ? 0.12 + Math.random() * 0.08    // bigger snowflakes
          : season === "autumn"
          ? 0.09 + Math.random() * 0.08    // chunky autumn leaves
          : 0.07 + Math.random() * 0.08,  // petals & pollen
        // Drift phase for sinusoidal sway
        phase: Math.random() * Math.PI * 2,
        // For autumn: extra tumble arc
        tumble: (Math.random() - 0.5) * 0.6,
      });
    }
    return data;
  }, [actualCount, area, height, season]);

  // Petal geometry — thin voxel quad
  const geom = useMemo(() => {
    if (season === "winter") return new THREE.BoxGeometry(1, 0.06, 1);     // flat snowflake
    if (season === "autumn") return new THREE.BoxGeometry(1, 0.12, 0.7);   // leaf shape
    return new THREE.BoxGeometry(1, 0.08, 0.85);                           // petal
  }, [season]);

  const mat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.petalColor),
      roughness: season === "winter" ? 0.4 : 0.7,
      metalness: season === "winter" ? 0.1 : 0.0,
      transparent: true,
      opacity: season === "winter" ? 0.92 : season === "summer" ? 0.72 : 0.88,
    });
  }, [theme.petalColor, season]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;

    // Global wind — gentle sinusoidal shift
    const windX = Math.sin(t * 0.38) * 0.55 + 0.22;
    const windZ = Math.cos(t * 0.28) * 0.35;
    // Autumn gusts
    const gustX = season === "autumn" ? Math.sin(t * 1.2) * 0.4 : 0;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]!;

      // Vertical movement
      if (season === "summer") {
        p.y += Math.abs(p.vy) * delta;  // rise
      } else {
        p.y -= p.vy * delta;
      }

      // Horizontal drift with wind + per-particle swirl
      const swirl = Math.sin(t * 1.1 + p.phase) * 0.25;
      p.x += (p.vx + windX + gustX + swirl) * delta;
      p.z += (p.vz + windZ) * delta;

      // Wrap bounds
      if (season === "summer" ? p.y > height + 2 : p.y < -4) {
        p.y = season === "summer" ? -2 : height + Math.random() * 3;
        p.x = (Math.random() - 0.5) * area;
        p.z = (Math.random() - 0.5) * area;
      }
      if (Math.abs(p.x) > area / 2) p.x = -Math.sign(p.x) * (area / 2 - 1);
      if (Math.abs(p.z) > area / 2) p.z = -Math.sign(p.z) * (area / 2 - 1);

      // Rotation — autumn leaves tumble harder
      p.rotX += p.rotSpeedX * delta + (season === "autumn" ? p.tumble * delta * 1.5 : 0);
      p.rotY += p.rotSpeedY * delta;
      p.rotZ += Math.sin(t * 2.2 + p.phase) * delta * (season === "winter" ? 0.2 : 0.8);

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rotX, p.rotY, p.rotZ);

      // Non-uniform scale for variety
      const ss = p.scale * (1 + Math.sin(t * 0.5 + p.phase) * 0.08);
      dummy.scale.set(ss, ss * (season === "winter" ? 0.4 : 0.55), ss * (season === "autumn" ? 0.75 : 1.1));
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geom, mat, actualCount]} />;
}

