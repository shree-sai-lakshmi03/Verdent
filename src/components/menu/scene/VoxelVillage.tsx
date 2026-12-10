import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { telemetry } from "@/store/gameStore";
import type { VillagerEntity } from "@/game/entities/EntityTypes";
import {
  stepVillagerEntity,
  type SimulationContext,
} from "@/game/entities/EntitySimulation";
import { ManorHouse } from "./ManorHouse";

interface VoxelVillageProps {
  terrainHeightAt: (x: number, z: number) => number;
  center?: [number, number];
  season?: "spring" | "summer" | "autumn" | "winter";
  isSolidAt?: (x: number, y: number, z: number) => boolean;
}

/**
 * Charming voxel village with wooden & cobblestone houses, stepped roofs,
 * lanterns, wooden fences, hay bales, village well, and autonomous living villagers.
 *
 * Villagers feature:
 * - 24h daily routines: visiting workplaces, farming, visiting public spaces, returning home to sleep at night.
 * - Social animations: facing each other, conversing, waving and gesturing arms.
 * - Child NPCs: visibly smaller proportions, lively playing, running, tag animations.
 * - Obstacle and terrain-aware navigation (no meaningless spinning in circles).
 * - Distance-based LOD performance optimization.
 */
export function VoxelVillage({
  terrainHeightAt,
  center = [530, -260],
  season = "spring",
  isSolidAt,
}: VoxelVillageProps) {
  const mats = useMemo(() => {
    return {
      cobble: new THREE.MeshStandardMaterial({ color: "#77777c", roughness: 0.95 }),
      plank: new THREE.MeshStandardMaterial({ color: "#a57d4c", roughness: 0.9 }),
      log: new THREE.MeshStandardMaterial({ color: "#634c32", roughness: 0.9 }),
      roof: new THREE.MeshStandardMaterial({ color: "#876239", roughness: 0.9 }),
      door: new THREE.MeshStandardMaterial({ color: "#543d26", roughness: 0.85 }),
      glass: new THREE.MeshStandardMaterial({ color: "#a4cde3", roughness: 0.2, transparent: true, opacity: 0.6 }),
      hay: new THREE.MeshStandardMaterial({ color: "#d9a425", roughness: 0.85 }),
      fence: new THREE.MeshStandardMaterial({ color: "#8a653c", roughness: 0.9 }),
      skin: new THREE.MeshStandardMaterial({ color: "#c6926f", roughness: 0.8 }),
      farmerBrown: new THREE.MeshStandardMaterial({ color: "#61472a", roughness: 0.85 }),
      librarianWhite: new THREE.MeshStandardMaterial({ color: "#e8e5dc", roughness: 0.85 }),
      blacksmithDark: new THREE.MeshStandardMaterial({ color: "#36363b", roughness: 0.85 }),
      lanternGlow: new THREE.MeshBasicMaterial({ color: "#ffe699" }),
      lanternIron: new THREE.MeshStandardMaterial({ color: "#2d2d30", metalness: 0.6, roughness: 0.4 }),
    };
  }, []);

  // Villagers with distinct home, work and public routine anchors
  const villagers = useRef<VillagerEntity[]>([
    {
      id: "v-farmer-1",
      name: "Arthur",
      profession: "Farmer",
      isChild: false,
      robeColor: "farmer",
      x: center[0] - 2,
      z: center[1] + 2,
      y: 0,
      yaw: 0.4,
      targetYaw: 0.4,
      speed: 0,
      activity: "idle",
      stateTimer: 2.5,
      homePos: [center[0], center[1]], // Village House 1
      workPos: [center[0] - 8, center[1] - 4], // Village Farm
      publicPos: [center[0] - 3, center[1] + 1], // Village Well / Square
      gestureTimer: 2,
    },
    {
      id: "v-librarian-1",
      name: "Beatrice",
      profession: "Librarian",
      isChild: false,
      robeColor: "librarian",
      x: center[0] + 6,
      z: center[1] - 3,
      y: 0,
      yaw: -1.2,
      targetYaw: -1.2,
      speed: 0,
      activity: "idle",
      stateTimer: 4.0,
      homePos: [center[0] + 10, center[1] + 6], // Village House 2
      workPos: [center[0] + 8, center[1] + 4], // Study desk / bookshelf area
      publicPos: [center[0] - 3, center[1] + 1], // Village Well
      gestureTimer: 3,
    },
    {
      id: "v-blacksmith-1",
      name: "Goran",
      profession: "Blacksmith",
      isChild: false,
      robeColor: "blacksmith",
      x: center[0] + 12,
      z: center[1] + 5,
      y: 0,
      yaw: 2.1,
      targetYaw: 2.1,
      speed: 0,
      activity: "idle",
      stateTimer: 1.8,
      homePos: [center[0] + 10, center[1] + 6],
      workPos: [center[0] + 12, center[1] + 8], // Forge
      publicPos: [center[0] - 3, center[1] + 1], // Village Well
      gestureTimer: 2.5,
    },
    // Child villagers (Smaller proportions, running, playing tag)
    {
      id: "v-child-1",
      name: "Leo",
      profession: "Child",
      isChild: true,
      robeColor: "farmer",
      x: center[0] - 5,
      z: center[1] + 8,
      y: 0,
      yaw: 1.0,
      targetYaw: 1.0,
      speed: 0,
      activity: "playing",
      stateTimer: 2.0,
      homePos: [center[0], center[1]],
      workPos: [center[0] - 4, center[1] + 6], // Playground near hay
      publicPos: [center[0] - 3, center[1] + 1], // Well
      gestureTimer: 1.5,
    },
    {
      id: "v-child-2",
      name: "Mia",
      profession: "Child",
      isChild: true,
      robeColor: "librarian",
      x: center[0] - 3,
      z: center[1] + 9,
      y: 0,
      yaw: -2.0,
      targetYaw: -2.0,
      speed: 0,
      activity: "playing",
      stateTimer: 2.5,
      homePos: [center[0] + 10, center[1] + 6],
      workPos: [center[0] - 4, center[1] + 6],
      publicPos: [center[0] - 3, center[1] + 1],
      gestureTimer: 1.8,
    },
  ]);

  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const legRefs = useRef<([THREE.Mesh | null, THREE.Mesh | null])[]>([]);
  const headRefs = useRef<(THREE.Group | null)[]>([]);
  const armRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;

    const dayProgress = (t * 0.05) % (Math.PI * 2);
    const timeOfDay = ((dayProgress / (Math.PI * 2)) * 24 + 12) % 24;
    const playerPos = { x: telemetry.x, y: telemetry.y, z: telemetry.z };

    const ctx: SimulationContext = {
      dt,
      timeOfDay,
      playerPos,
      isSolidAt,
      terrainHeightAt,
    };

    villagers.current.forEach((v, idx) => {
      const g = groupRefs.current[idx];
      if (!g) return;

      const distToPlayer = Math.hypot(playerPos.x - v.x, playerPos.z - v.z);
      // LOD optimization: distance > 80 skips detailed updates
      if (distToPlayer > 80 && Math.floor(t * 60 + idx) % 4 !== 0) {
        return;
      }

      // Step routine, schedule and social simulation
      stepVillagerEntity(v, villagers.current, ctx);

      // Transform group
      g.position.set(v.x, v.y, v.z);
      g.rotation.y = -v.yaw + Math.PI / 2;

      const legs = legRefs.current[idx];
      const head = headRefs.current[idx];
      const arms = armRefs.current[idx];

      if (v.activity === "sleeping") {
        // Bed sleeping posture
        g.position.y = v.y - 0.3;
        if (legs) {
          legs.forEach((l) => {
            if (l) l.rotation.x = 0;
          });
        }
        if (head) {
          head.rotation.x = 0.5;
          head.rotation.y = 0;
        }
      } else if (v.speed > 0) {
        // Walking or running leg swing
        const gaitMultiplier = v.isChild ? 11 : 7.5;
        const swing = Math.sin(t * gaitMultiplier) * (v.isChild ? 0.52 : 0.4);
        if (legs) {
          if (legs[0]) legs[0].rotation.x = swing;
          if (legs[1]) legs[1].rotation.x = -swing;
        }
        if (head) {
          head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0, dt * 5);
          head.rotation.y = Math.sin(t * 3 + idx) * 0.08;
        }
        if (arms) {
          arms.rotation.x = 0;
        }
      } else {
        // Idle / standing
        if (legs) {
          legs.forEach((l) => {
            if (l) l.rotation.x = THREE.MathUtils.lerp(l.rotation.x, 0, dt * 6);
          });
        }

        if (head) {
          if (v.gestureType === "nod") {
            head.rotation.x = Math.sin(t * 8) * 0.2;
            head.rotation.y = 0;
          } else if (v.gestureType === "talk") {
            head.rotation.x = Math.sin(t * 5) * 0.1;
            head.rotation.y = Math.sin(t * 3 + idx) * 0.25;
          } else {
            head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0, dt * 4);
            head.rotation.y = Math.sin(t * 1.2 + idx * 2) * 0.22;
          }
        }

        // Arm gestures (waving / folded talking)
        if (arms) {
          if (v.gestureType === "wave") {
            arms.rotation.z = Math.sin(t * 10) * 0.25;
            arms.rotation.x = -0.3;
          } else if (v.gestureType === "work") {
            arms.rotation.x = Math.sin(t * 6) * 0.25;
            arms.rotation.z = 0;
          } else {
            arms.rotation.x = 0;
            arms.rotation.z = 0;
          }
        }
      }
    });
  });

  return (
    <group>
      {/* Grand Medieval Manor Houses replicating the neighbourhood */}
      {/* 1. Primary Central Estate Manor */}
      <ManorHouse
        pos={[center[0], terrainHeightAt(center[0], center[1]), center[1]]}
        mats={mats}
        rot={0.05}
        scale={1.0}
      />
      {/* 2. Eastern Neighbourhood Manor */}
      <ManorHouse
        pos={[center[0] + 16, terrainHeightAt(center[0] + 16, center[1] + 10), center[1] + 10]}
        mats={mats}
        rot={-0.35}
        scale={0.92}
      />
      {/* 3. Western Hillside Manor */}
      <ManorHouse
        pos={[center[0] - 18, terrainHeightAt(center[0] - 18, center[1] + 6), center[1] + 6]}
        mats={mats}
        rot={0.3}
        scale={0.9}
      />

      {/* Traditional Village Cottages & Agricultural Farm */}
      <VillageHouse
        pos={[center[0] + 8, terrainHeightAt(center[0] + 8, center[1] - 12), center[1] - 12]}
        mats={mats}
        rot={-0.2}
      />
      <VillageFarm
        pos={[center[0] - 8, terrainHeightAt(center[0] - 8, center[1] - 4), center[1] - 4]}
        mats={mats}
      />

      {/* Village Street Lantern */}
      <group position={[center[0] + 4, terrainHeightAt(center[0] + 4, center[1] + 1), center[1] + 1]}>
        <mesh position={[0, 1.5, 0]} material={mats.fence} castShadow>
          <boxGeometry args={[0.25, 3.0, 0.25]} />
        </mesh>
        <mesh position={[0, 3.1, 0]} material={mats.lanternIron} castShadow>
          <boxGeometry args={[0.6, 0.2, 0.6]} />
        </mesh>
        <mesh position={[0, 2.7, 0]} material={mats.lanternGlow}>
          <boxGeometry args={[0.4, 0.5, 0.4]} />
        </mesh>
        <pointLight position={[0, 2.7, 0]} color="#ffb04f" intensity={2.4} distance={12} />
      </group>

      {/* Hay Bales Stack */}
      <group position={[center[0] - 4, terrainHeightAt(center[0] - 4, center[1] + 5), center[1] + 5]}>
        <mesh position={[0, 0.5, 0]} material={mats.hay} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
        <mesh position={[1, 0.5, 0]} material={mats.hay} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
        <mesh position={[0.5, 1.5, 0]} material={mats.hay} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      </group>

      {/* Cherry Blossom Trees */}
      <CherryBlossomTree
        pos={[center[0] - 12, terrainHeightAt(center[0] - 12, center[1] - 2), center[1] - 2]}
        season={season}
        scale={1.15}
      />
      <CherryBlossomTree
        pos={[center[0] + 7, terrainHeightAt(center[0] + 7, center[1] - 10), center[1] - 10]}
        season={season}
        scale={0.95}
      />

      {/* Village Well at the Town Square */}
      <VillageWell
        pos={[center[0] - 3, terrainHeightAt(center[0] - 3, center[1] + 1), center[1] + 1]}
        mats={mats}
      />

      {/* Living Autonomous Villagers */}
      {villagers.current.map((v, i) => {
        const robeMat =
          v.robeColor === "farmer"
            ? mats.farmerBrown
            : v.robeColor === "librarian"
            ? mats.librarianWhite
            : mats.blacksmithDark;

        return (
          <group
            key={v.id}
            ref={(el) => {
              groupRefs.current[i] = el;
            }}
          >
            <VillagerModel
              mats={mats}
              robe={robeMat}
              isChild={v.isChild}
              setHead={(h) => {
                headRefs.current[i] = h;
              }}
              setLegs={(l) => {
                legRefs.current[i] = l;
              }}
              setArms={(a) => {
                armRefs.current[i] = a;
              }}
            />
          </group>
        );
      })}
    </group>
  );
}

// -------------------------------------------------------------
// VILLAGE BUILDINGS (Cubic Architectural Models)
// -------------------------------------------------------------

function VillageHouse({
  pos,
  mats,
  rot = 0,
}: {
  pos: [number, number, number];
  mats: any;
  rot?: number;
}) {
  return (
    <group position={pos} rotation-y={rot}>
      {/* Cobblestone Foundation */}
      <mesh position={[0, 0.5, 0]} material={mats.cobble} castShadow receiveShadow>
        <boxGeometry args={[5, 1, 6]} />
      </mesh>
      {/* Wooden Walls */}
      <mesh position={[0, 2.0, 0]} material={mats.plank} castShadow receiveShadow>
        <boxGeometry args={[4.8, 2.0, 5.8]} />
      </mesh>
      {/* 4 Corner Logs */}
      {(
        [[-2.4, -2.9], [2.4, -2.9], [-2.4, 2.9], [2.4, 2.9]] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, 2.0, z]} material={mats.log} castShadow>
          <boxGeometry args={[0.55, 3.0, 0.55]} />
        </mesh>
      ))}
      {/* Door */}
      <mesh position={[0, 1.5, 2.92]} material={mats.door} castShadow>
        <boxGeometry args={[1.0, 1.8, 0.1]} />
      </mesh>
      {/* Windows with glass */}
      <mesh position={[-1.5, 2.2, 2.92]} material={mats.glass}>
        <boxGeometry args={[0.8, 0.8, 0.1]} />
      </mesh>
      <mesh position={[1.5, 2.2, 2.92]} material={mats.glass}>
        <boxGeometry args={[0.8, 0.8, 0.1]} />
      </mesh>
      {/* Stepped A-Frame Roof */}
      <mesh position={[0, 3.4, 0]} material={mats.roof} castShadow>
        <boxGeometry args={[5.4, 0.6, 6.4]} />
      </mesh>
      <mesh position={[0, 4.0, 0]} material={mats.roof} castShadow>
        <boxGeometry args={[4.0, 0.6, 6.4]} />
      </mesh>
      <mesh position={[0, 4.6, 0]} material={mats.roof} castShadow>
        <boxGeometry args={[2.4, 0.6, 6.4]} />
      </mesh>
      <mesh position={[0, 5.1, 0]} material={mats.roof} castShadow>
        <boxGeometry args={[1.0, 0.4, 6.4]} />
      </mesh>
    </group>
  );
}

function VillageFarm({
  pos,
  mats,
}: {
  pos: [number, number, number];
  mats: any;
}) {
  return (
    <group position={pos}>
      {/* Farmland soil base */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.3, 4.0]} />
        <meshStandardMaterial color="#4a3728" roughness={0.9} />
      </mesh>
      {/* Water canal in centre */}
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <boxGeometry args={[0.6, 0.28, 4.0]} />
        <meshStandardMaterial color="#2d5e88" roughness={0.2} transparent opacity={0.8} />
      </mesh>
      {/* Crop rows (wheat / carrots) */}
      {[-1.3, -0.65, 0.65, 1.3].map((x, i) => (
        <group key={i} position={[x, 0.5, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.45, 0.45, 3.8]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#7bb026" : "#c49a1d"} roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Surrounding fences */}
      <mesh position={[-2.1, 0.7, 0]} material={mats.fence} castShadow>
        <boxGeometry args={[0.15, 0.6, 4.2]} />
      </mesh>
      <mesh position={[0, 0.7, 2.1]} material={mats.fence} castShadow>
        <boxGeometry args={[4.2, 0.6, 0.15]} />
      </mesh>
      <mesh position={[0, 0.7, -2.1]} material={mats.fence} castShadow>
        <boxGeometry args={[4.2, 0.6, 0.15]} />
      </mesh>
      <mesh position={[2.1, 0.7, 0]} material={mats.fence} castShadow>
        <boxGeometry args={[0.15, 0.6, 4.2]} />
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// VILLAGER MODEL (Supports Adult & Child Proportions)
// -------------------------------------------------------------
function VillagerModel({
  mats,
  robe,
  isChild = false,
  setHead,
  setLegs,
  setArms,
}: {
  mats: any;
  robe: THREE.Material;
  isChild?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null]) => void;
  setArms: (arms: THREE.Mesh | null) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null]>([null, null]);

  // Children have visibly smaller proportions (scale 0.48 vs 0.78) and cute large head
  const scale = isChild ? 0.48 : 0.78;
  const headScale = isChild ? 1.15 : 1.0;

  return (
    <group scale={scale}>
      {/* Head */}
      <group
        position={[0, 1.8, 0]}
        scale={headScale}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh position={[0, 0.2, 0]} material={mats.skin} castShadow>
          <boxGeometry args={[0.5, 0.6, 0.5]} />
        </mesh>
        {/* Iconic Large Voxel Nose */}
        <mesh position={[0, 0.05, 0.32]} material={mats.skin} castShadow>
          <boxGeometry args={[0.14, 0.25, 0.15]} />
        </mesh>
        {/* Eyebrows & Eyes */}
        <mesh position={[0.12, 0.22, 0.26]} material={mats.farmerBrown}>
          <boxGeometry args={[0.08, 0.08, 0.04]} />
        </mesh>
        <mesh position={[-0.12, 0.22, 0.26]} material={mats.farmerBrown}>
          <boxGeometry args={[0.08, 0.08, 0.04]} />
        </mesh>
      </group>

      {/* Robe / Body */}
      <mesh position={[0, 1.15, 0]} material={robe} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.85, 0.45]} />
      </mesh>

      {/* Folded Arms with Gesture Pivot */}
      <mesh
        position={[0, 1.1, 0.26]}
        material={robe}
        castShadow
        ref={(el) => {
          setArms(el);
        }}
      >
        <boxGeometry args={[0.68, 0.3, 0.22]} />
      </mesh>

      {/* Lower Robe Flap */}
      <mesh position={[0, 0.6, 0]} material={robe} castShadow>
        <boxGeometry args={[0.55, 0.4, 0.4]} />
      </mesh>

      {/* 2 Legs */}
      <mesh
        position={[-0.14, 0.25, 0]}
        material={mats.skin}
        castShadow
        ref={(el) => {
          legsRef.current[0] = el;
          setLegs(legsRef.current);
        }}
      >
        <boxGeometry args={[0.18, 0.5, 0.2]} />
      </mesh>
      <mesh
        position={[0.14, 0.25, 0]}
        material={mats.skin}
        castShadow
        ref={(el) => {
          legsRef.current[1] = el;
          setLegs(legsRef.current);
        }}
      >
        <boxGeometry args={[0.18, 0.5, 0.2]} />
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// CHERRY BLOSSOM TREE
// -------------------------------------------------------------
function CherryBlossomTree({
  pos,
  season = "spring",
  scale = 1.0,
}: {
  pos: [number, number, number];
  season?: string;
  scale?: number;
}) {
  const leafColor =
    season === "spring"
      ? "#f4a0c8"
      : season === "summer"
      ? "#c06080"
      : season === "autumn"
      ? "#c87040"
      : "#e0c8d0";

  const trunkColor = "#4a2810";
  const barkAccent = "#3a1e08";

  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[0.6, 3.0, 0.6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      <mesh position={[0.08, 1.5, 0.1]} castShadow>
        <boxGeometry args={[0.08, 2.9, 0.08]} />
        <meshStandardMaterial color={barkAccent} roughness={0.98} />
      </mesh>

      <mesh position={[0.9, 2.8, 0]} rotation-z={-0.55} castShadow>
        <boxGeometry args={[0.3, 1.8, 0.3]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      <mesh position={[-0.85, 3.0, 0.2]} rotation-z={0.5} castShadow>
        <boxGeometry args={[0.28, 1.6, 0.28]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      <mesh position={[0.2, 3.1, 0.9]} rotation-x={-0.5} castShadow>
        <boxGeometry args={[0.26, 1.5, 0.26]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>

      <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 1.0, 3.6]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 5.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.9, 2.8]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 6.2, 0]} castShadow>
        <boxGeometry args={[1.8, 0.8, 1.8]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[1.9, 4.0, 0]} castShadow>
        <boxGeometry args={[1.2, 0.7, 2.2]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[-1.9, 4.0, 0]} castShadow>
        <boxGeometry args={[1.2, 0.7, 2.2]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.0, 1.9]} castShadow>
        <boxGeometry args={[2.2, 0.7, 1.2]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.0, -1.9]} castShadow>
        <boxGeometry args={[2.2, 0.7, 1.2]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[1.6, 3.8, 1.6]} castShadow>
        <boxGeometry args={[1.1, 0.6, 1.1]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[-1.6, 3.8, 1.6]} castShadow>
        <boxGeometry args={[1.1, 0.6, 1.1]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[1.6, 3.8, -1.6]} castShadow>
        <boxGeometry args={[1.1, 0.6, 1.1]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
      <mesh position={[-1.6, 3.8, -1.6]} castShadow>
        <boxGeometry args={[1.1, 0.6, 1.1]} />
        <meshStandardMaterial color={leafColor} roughness={0.85} />
      </mesh>
    </group>
  );
}

// -------------------------------------------------------------
// VILLAGE WELL
// -------------------------------------------------------------
function VillageWell({
  pos,
  mats,
}: {
  pos: [number, number, number];
  mats: any;
}) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.0, 2.4]} />
        <meshStandardMaterial color="#6a6a72" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.55, 0]} receiveShadow>
        <boxGeometry args={[1.6, 0.9, 1.6]} />
        <meshStandardMaterial color="#1a3a5a" roughness={0.3} transparent opacity={0.85} />
      </mesh>
      {(
        [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, 1.5, z]} material={mats.log} castShadow>
          <boxGeometry args={[0.3, 2.0, 0.3]} />
        </mesh>
      ))}
      <mesh position={[0, 2.6, 0]} material={mats.log} castShadow>
        <boxGeometry args={[2.4, 0.3, 0.3]} />
      </mesh>
      <mesh position={[0, 2.9, 0]} material={mats.roof} castShadow>
        <boxGeometry args={[2.6, 0.2, 1.4]} />
      </mesh>
      <mesh position={[0, 2.7, 0.65]} rotation-x={0.4} material={mats.roof} castShadow>
        <boxGeometry args={[2.6, 0.2, 1.4]} />
      </mesh>
      <mesh position={[0, 2.7, -0.65]} rotation-x={-0.4} material={mats.roof} castShadow>
        <boxGeometry args={[2.6, 0.2, 1.4]} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <boxGeometry args={[0.08, 0.8, 0.08]} />
        <meshStandardMaterial color="#8a7050" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[0.35, 0.3, 0.35]} />
        <meshStandardMaterial color="#5a4030" roughness={0.85} />
      </mesh>
    </group>
  );
}
