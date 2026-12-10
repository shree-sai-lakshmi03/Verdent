import { useMemo } from "react";
import * as THREE from "three";

interface VegetationDetailProps {
  terrainHeightAt: (x: number, z: number) => number;
  center?: [number, number];
  count?: number;
  season?: "spring" | "summer" | "autumn" | "winter";
}

/** Deterministic seeded PRNG */
function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

/**
 * 3D Ground Vegetation Details — rich, season-aware voxel environment:
 *
 * Spring:   Cherry blossom petals on grass, pink & white flowers, ponds with lily pads
 * Summer:   Red/brown mushrooms, tall ferns, beehives on birch, dense wildflowers
 * Autumn:   Gold & amber fallen leaves, pumpkins, hay bales, lanterns on sticks
 * Winter:   Snow-capped rocks, frozen pond edges, pine saplings, icicles
 */
export function VegetationDetail({
  terrainHeightAt,
  center = [552, -240],
  count = 120,
  season = "summer",
}: VegetationDetailProps) {
  const items = useMemo(() => {
    const rng = seededRand(center[0] * 73856093 ^ center[1] * 19349663);
    const list: Array<{
      type: string;
      x: number;
      y: number;
      z: number;
      color: string;
      scale: number;
      rot?: number;
      variant?: number;
    }> = [];

    // Colour palettes per season
    const flowerColors: Record<string, string[]> = {
      spring:  ["#ff6eb4", "#ffb7d5", "#ffffff", "#ffd6e8", "#e8a0c8", "#ffaad4"],
      summer:  ["#d62828", "#f4a261", "#457b9d", "#ffffff", "#e63946", "#fcbf49", "#a8dadc"],
      autumn:  ["#e58c00", "#d64000", "#fcbf49", "#ffffff", "#b56000", "#cc4400"],
      winter:  ["#c8ddf0", "#ffffff", "#aabbcc", "#ddeeff"],
    };
    const mushColors: Record<string, string[]> = {
      spring:  ["#e08080", "#b05050"],
      summer:  ["#b7094c", "#8d5b4c", "#cc1133", "#882200"],
      autumn:  ["#c47800", "#885500", "#aa3300"],
      winter:  ["#997777", "#775555"],
    };

    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const r = 3 + rng() * 32;
      const x = Math.round(center[0] + Math.cos(angle) * r);
      const z = Math.round(center[1] + Math.sin(angle) * r);
      const y = terrainHeightAt(x, z);
      const type = rng();

      if (season === "spring") {
        const fc = flowerColors["spring"]!;
        const mc = mushColors["spring"]!;
        if (type < 0.5) {
          list.push({ type: "flower", x, y: y + 0.5, z,
            color: fc[Math.floor(rng() * fc.length)]!,
            scale: 0.3 + rng() * 0.2 });
        } else if (type < 0.68) {
          list.push({ type: "mushroom", x, y: y + 0.3, z,
            color: mc[Math.floor(rng() * mc.length)]!,
            scale: 0.25 + rng() * 0.12 });
        } else if (type < 0.82) {
          list.push({ type: "lilypad", x, y: y + 0.1, z, color: "#2d6a2d", scale: 0.5 + rng() * 0.3 });
        } else {
          list.push({ type: "log", x, y: y + 0.25, z, color: "#6b3a1f", scale: 0.4 + rng() * 0.3, rot: rng() * Math.PI });
        }
      } else if (season === "summer") {
        const fc = flowerColors["summer"]!;
        const mc = mushColors["summer"]!;
        if (type < 0.42) {
          list.push({ type: "flower", x, y: y + 0.5, z,
            color: fc[Math.floor(rng() * fc.length)]!,
            scale: 0.32 + rng() * 0.22 });
        } else if (type < 0.62) {
          list.push({ type: "mushroom", x, y: y + 0.35, z,
            color: mc[Math.floor(rng() * mc.length)]!,
            scale: 0.28 + rng() * 0.14 });
        } else if (type < 0.76) {
          list.push({ type: "fern", x, y: y + 0.5, z, color: "#2e7d32", scale: 0.4 + rng() * 0.3 });
        } else if (type < 0.86) {
          list.push({ type: "beehive", x, y: y + 1.5, z, color: "#c8860a", scale: 0.5 + rng() * 0.2 });
        } else {
          list.push({ type: "log", x, y: y + 0.25, z, color: "#5c4028", scale: 0.5 + rng() * 0.4, rot: rng() * Math.PI });
        }
      } else if (season === "autumn") {
        const fc = flowerColors["autumn"]!;
        const mc = mushColors["autumn"]!;
        if (type < 0.38) {
          list.push({ type: "flower", x, y: y + 0.5, z,
            color: fc[Math.floor(rng() * fc.length)]!,
            scale: 0.3 + rng() * 0.2 });
        } else if (type < 0.52) {
          list.push({ type: "pumpkin", x, y: y + 0.4, z, color: "#d4620a", scale: 0.5 + rng() * 0.2 });
        } else if (type < 0.66) {
          list.push({ type: "haybale", x, y: y + 0.4, z, color: "#d9a425", scale: 0.5 + rng() * 0.2, rot: rng() * Math.PI });
        } else if (type < 0.78) {
          list.push({ type: "mushroom", x, y: y + 0.3, z,
            color: mc[Math.floor(rng() * mc.length)]!,
            scale: 0.25 + rng() * 0.12 });
        } else if (type < 0.90) {
          list.push({ type: "beehive", x, y: y + 1.6, z, color: "#b87a08", scale: 0.5 + rng() * 0.15 });
        } else {
          list.push({ type: "log", x, y: y + 0.25, z, color: "#5c3a1a", scale: 0.5 + rng() * 0.3, rot: rng() * Math.PI });
        }
      } else {
        // winter
        if (type < 0.4) {
          list.push({ type: "snowrock", x, y: y + 0.4, z, color: "#aabbcc", scale: 0.4 + rng() * 0.4 });
        } else if (type < 0.6) {
          list.push({ type: "pinesapling", x, y: y + 0.5, z, color: "#2d5a27", scale: 0.3 + rng() * 0.2 });
        } else if (type < 0.75) {
          list.push({ type: "icicle", x, y: y + 0.5, z, color: "#c8ddf0", scale: 0.2 + rng() * 0.15 });
        } else {
          list.push({ type: "log", x, y: y + 0.25, z, color: "#4a3a2a", scale: 0.5 + rng() * 0.3, rot: rng() * Math.PI });
        }
      }
    }
    return list;
  }, [center, count, terrainHeightAt, season]);

  const stemMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4f772d", roughness: 0.9 }), []);

  return (
    <group>
      {items.map((item, idx) => {
        // === Flower ===
        if (item.type === "flower") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              {/* Stem */}
              <mesh position={[0, 0, 0]} material={stemMat}>
                <boxGeometry args={[0.15, 1.0, 0.15]} />
              </mesh>
              {/* Head: cross-petal pattern */}
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[0.6, 0.3, 0.2]} />
                <meshStandardMaterial color={item.color} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[0.2, 0.3, 0.6]} />
                <meshStandardMaterial color={item.color} roughness={0.6} />
              </mesh>
              {/* Centre */}
              <mesh position={[0, 0.52, 0]}>
                <boxGeometry args={[0.2, 0.25, 0.2]} />
                <meshStandardMaterial color="#ffe680" roughness={0.5} />
              </mesh>
            </group>
          );
        }

        // === Mushroom ===
        if (item.type === "mushroom") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              {/* Stalk */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.22, 0.6, 0.22]} />
                <meshStandardMaterial color="#f0ead6" roughness={0.9} />
              </mesh>
              {/* Cap */}
              <mesh position={[0, 0.42, 0]}>
                <boxGeometry args={[0.75, 0.38, 0.75]} />
                <meshStandardMaterial color={item.color} roughness={0.75} />
              </mesh>
              {/* White spots on cap */}
              <mesh position={[0.18, 0.62, 0.18]}>
                <boxGeometry args={[0.1, 0.05, 0.1]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
              </mesh>
              <mesh position={[-0.14, 0.62, 0.1]}>
                <boxGeometry args={[0.08, 0.05, 0.08]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
              </mesh>
            </group>
          );
        }

        // === Fern ===
        if (item.type === "fern") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              <mesh position={[0, 0.3, 0]}>
                <boxGeometry args={[0.8, 0.6, 0.15]} />
                <meshStandardMaterial color={item.color} roughness={0.85} />
              </mesh>
              <mesh position={[0.2, 0.5, 0.1]} rotation-z={-0.4}>
                <boxGeometry args={[0.6, 0.15, 0.1]} />
                <meshStandardMaterial color="#1b5e20" roughness={0.85} />
              </mesh>
              <mesh position={[-0.2, 0.5, -0.1]} rotation-z={0.4}>
                <boxGeometry args={[0.6, 0.15, 0.1]} />
                <meshStandardMaterial color="#1b5e20" roughness={0.85} />
              </mesh>
            </group>
          );
        }

        // === Beehive ===
        if (item.type === "beehive") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              {/* Birch wood support log */}
              <mesh position={[0, -0.6, 0]}>
                <boxGeometry args={[0.18, 1.2, 0.18]} />
                <meshStandardMaterial color="#c8c0a0" roughness={0.9} />
              </mesh>
              {/* Hive body */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.7, 0.55, 0.55]} />
                <meshStandardMaterial color={item.color} roughness={0.8} />
              </mesh>
              {/* Honey stripes */}
              <mesh position={[0, 0.1, 0.28]}>
                <boxGeometry args={[0.68, 0.08, 0.02]} />
                <meshStandardMaterial color="#f5a623" roughness={0.7} />
              </mesh>
              {/* Entry hole */}
              <mesh position={[0, -0.1, 0.28]}>
                <boxGeometry args={[0.16, 0.14, 0.02]} />
                <meshStandardMaterial color="#332200" roughness={0.9} />
              </mesh>
              {/* Bee 1 */}
              <group position={[0.5, 0.3, 0.3]}>
                <mesh>
                  <boxGeometry args={[0.18, 0.1, 0.1]} />
                  <meshStandardMaterial color="#f5c518" roughness={0.6} />
                </mesh>
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[0.08, 0.08, 0.08]} />
                  <meshStandardMaterial color="#222222" roughness={0.5} />
                </mesh>
              </group>
              {/* Bee 2 */}
              <group position={[-0.4, 0.5, 0.2]}>
                <mesh>
                  <boxGeometry args={[0.16, 0.09, 0.09]} />
                  <meshStandardMaterial color="#f5c518" roughness={0.6} />
                </mesh>
              </group>
            </group>
          );
        }

        // === Lily pad ===
        if (item.type === "lilypad") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              <mesh>
                <boxGeometry args={[0.8, 0.07, 0.8]} />
                <meshStandardMaterial color={item.color} roughness={0.9} />
              </mesh>
              {/* Small pink flower on pad */}
              <mesh position={[0.1, 0.1, 0.1]}>
                <boxGeometry args={[0.22, 0.14, 0.22]} />
                <meshStandardMaterial color="#ff88bb" roughness={0.6} />
              </mesh>
            </group>
          );
        }

        // === Pumpkin ===
        if (item.type === "pumpkin") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              {/* Main pumpkin body with ridge detail */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.75, 0.6, 0.75]} />
                <meshStandardMaterial color={item.color} roughness={0.8} />
              </mesh>
              {/* Ridge left */}
              <mesh position={[-0.26, 0, 0]}>
                <boxGeometry args={[0.08, 0.6, 0.72]} />
                <meshStandardMaterial color="#c05500" roughness={0.85} />
              </mesh>
              <mesh position={[0.26, 0, 0]}>
                <boxGeometry args={[0.08, 0.6, 0.72]} />
                <meshStandardMaterial color="#c05500" roughness={0.85} />
              </mesh>
              {/* Stem */}
              <mesh position={[0, 0.38, 0]}>
                <boxGeometry args={[0.1, 0.2, 0.1]} />
                <meshStandardMaterial color="#4a7c3f" roughness={0.9} />
              </mesh>
              {/* Carved face */}
              <mesh position={[0, 0.05, 0.38]}>
                <boxGeometry args={[0.26, 0.14, 0.02]} />
                <meshStandardMaterial color="#ff8800" emissive="#ff4400" emissiveIntensity={0.5} />
              </mesh>
            </group>
          );
        }

        // === Hay bale ===
        if (item.type === "haybale") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} rotation-y={item.rot ?? 0} scale={item.scale}>
              <mesh>
                <boxGeometry args={[0.9, 0.8, 0.9]} />
                <meshStandardMaterial color={item.color} roughness={0.9} />
              </mesh>
              {/* Binding straps */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.92, 0.1, 0.92]} />
                <meshStandardMaterial color="#8a6a10" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.1, 0.82, 0.92]} />
                <meshStandardMaterial color="#8a6a10" roughness={0.9} />
              </mesh>
            </group>
          );
        }

        // === Snow rock ===
        if (item.type === "snowrock") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              {/* Base rock */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.8, 0.5, 0.8]} />
                <meshStandardMaterial color="#6a7a8a" roughness={0.95} />
              </mesh>
              {/* Snow cap */}
              <mesh position={[0, 0.32, 0]}>
                <boxGeometry args={[0.84, 0.18, 0.84]} />
                <meshStandardMaterial color="#f0f4f8" roughness={0.6} />
              </mesh>
            </group>
          );
        }

        // === Pine sapling ===
        if (item.type === "pinesapling") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              <mesh position={[0, 0.3, 0]}>
                <boxGeometry args={[0.12, 0.6, 0.12]} />
                <meshStandardMaterial color="#5a3820" roughness={0.9} />
              </mesh>
              {/* 3 tiers of conical leaves */}
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[0.6, 0.25, 0.6]} />
                <meshStandardMaterial color={item.color} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.75, 0]}>
                <boxGeometry args={[0.42, 0.22, 0.42]} />
                <meshStandardMaterial color="#2a5225" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.95, 0]}>
                <boxGeometry args={[0.24, 0.2, 0.24]} />
                <meshStandardMaterial color="#224020" roughness={0.85} />
              </mesh>
            </group>
          );
        }

        // === Icicle ===
        if (item.type === "icicle") {
          return (
            <group key={idx} position={[item.x, item.y, item.z]} scale={item.scale}>
              <mesh position={[0, 0.3, 0]}>
                <boxGeometry args={[0.12, 0.6, 0.12]} />
                <meshStandardMaterial color={item.color} roughness={0.2} metalness={0.3} transparent opacity={0.85} />
              </mesh>
              <mesh position={[0.14, 0.2, 0]}>
                <boxGeometry args={[0.08, 0.4, 0.08]} />
                <meshStandardMaterial color={item.color} roughness={0.2} metalness={0.3} transparent opacity={0.8} />
              </mesh>
              <mesh position={[-0.1, 0.25, 0.1]}>
                <boxGeometry args={[0.07, 0.5, 0.07]} />
                <meshStandardMaterial color={item.color} roughness={0.2} metalness={0.3} transparent opacity={0.75} />
              </mesh>
            </group>
          );
        }

        // === Fallen log ===
        return (
          <group key={idx} position={[item.x, item.y, item.z]} rotation-y={item.rot ?? 0} scale={item.scale}>
            <mesh>
              <boxGeometry args={[0.6, 0.5, 2.0]} />
              <meshStandardMaterial color={item.color} roughness={0.9} />
            </mesh>
            {/* Log end grain rings */}
            <mesh position={[0, 0, 1.0]}>
              <boxGeometry args={[0.6, 0.5, 0.05]} />
              <meshStandardMaterial color="#8b5e3c" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0, -1.0]}>
              <boxGeometry args={[0.6, 0.5, 0.05]} />
              <meshStandardMaterial color="#8b5e3c" roughness={0.9} />
            </mesh>
            {/* Moss on top */}
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[0.58, 0.08, 1.9]} />
              <meshStandardMaterial color="#4a7a3a" roughness={0.95} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
