import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { telemetry, useGame } from "@/store/gameStore";
import type { AnimalEntity, AnimalSpecies, PetData, PetPersonality } from "@/game/entities/EntityTypes";
import {
  SPECIES_CONFIG,
  stepAnimalEntity,
  type SimulationContext,
} from "@/game/entities/EntitySimulation";
import { loadWorldPets, saveWorldPets } from "@/game/entities/PetStorage";

export type { AnimalSpecies as AnimalType };

interface VoxelCreaturesProps {
  terrainHeightAt: (x: number, z: number) => number;
  center?: [number, number];
  radius?: number;
  seedId?: string;
  isSolidAt?: (x: number, y: number, z: number) => boolean;
}

const DEFAULT_PET_NAMES: Record<AnimalSpecies, string[]> = {
  wolf: ["Luna", "Ghost", "Fang", "Shadow", "Rusty"],
  cat: ["Milo", "Ginger", "Cleo", "Jasper", "Simba"],
  horse: ["Thunder", "Spirit", "Comet", "Pegasus", "Blaze"],
  sheep: ["Woolly", "Cloud", "Cotton"],
  cow: ["Bessie", "Daisy", "Mocha"],
  pig: ["Oinkers", "Truffle", "Barnaby"],
  chicken: ["Feathers", "Pip", "Nugget"],
};

const PERSONALITIES: PetPersonality[] = ["playful", "loyal", "calm", "adventurous", "cautious"];

/**
 * Autonomous Living Creatures for VERDANT:
 * Sheep, Cow, Pig, Chicken, Wolf, Cat, and Horse.
 *
 * Capabilities:
 * - Species-specific speeds, gait frequencies, fear distance, grazing and sleep cycles.
 * - Distance-based LOD update optimization (simplified tick for far entities).
 * - Full interactive Pet System: right-click to tame/sit/stand, with unique names, persistent traits and world saves.
 * - Leg swings, head turns, grazing dips, sitting postures, and resting states.
 */
export function VoxelCreatures({
  terrainHeightAt,
  center = [552, -240],
  radius = 28,
  seedId,
  isSolidAt,
}: VoxelCreaturesProps) {
  // Shared voxel materials
  const mats = useMemo(() => {
    return {
      fleece: new THREE.MeshStandardMaterial({ color: "#f0ede1", roughness: 0.9 }),
      skin: new THREE.MeshStandardMaterial({ color: "#e8c9b5", roughness: 0.8 }),
      cowBrown: new THREE.MeshStandardMaterial({ color: "#543d2b", roughness: 0.85 }),
      cowWhite: new THREE.MeshStandardMaterial({ color: "#f5f5f5", roughness: 0.85 }),
      pigPink: new THREE.MeshStandardMaterial({ color: "#f4a2a8", roughness: 0.8 }),
      chickenWhite: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 }),
      chickenComb: new THREE.MeshStandardMaterial({ color: "#d62828", roughness: 0.8 }),
      chickenBeak: new THREE.MeshStandardMaterial({ color: "#f77f00", roughness: 0.7 }),
      wolfGrey: new THREE.MeshStandardMaterial({ color: "#cfd2d6", roughness: 0.85 }),
      wolfSnout: new THREE.MeshStandardMaterial({ color: "#7f838a", roughness: 0.85 }),
      wolfCollar: new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.6 }),
      catGinger: new THREE.MeshStandardMaterial({ color: "#e38b29", roughness: 0.8 }),
      catWhite: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 }),
      catCollar: new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.6 }),
      eyesDark: new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.5 }),
      eyeWhite: new THREE.MeshStandardMaterial({ color: "#f0f0f0", roughness: 0.4 }),
      horn: new THREE.MeshStandardMaterial({ color: "#403a35", roughness: 0.7 }),
      horseBrown: new THREE.MeshStandardMaterial({ color: "#7d4a1e", roughness: 0.85 }),
      horseDark: new THREE.MeshStandardMaterial({ color: "#3d2010", roughness: 0.85 }),
      horseMane: new THREE.MeshStandardMaterial({ color: "#1a0e06", roughness: 0.8 }),
      horseHoof: new THREE.MeshStandardMaterial({ color: "#1a1510", roughness: 0.7 }),
      horseSaddle: new THREE.MeshStandardMaterial({ color: "#8b4513", roughness: 0.7 }),
    };
  }, []);

  // Spawn initial animal population
  const animals = useRef<AnimalEntity[]>([
    {
      id: "sheep-1",
      species: "sheep",
      x: center[0] - 6,
      z: center[1] + 4,
      y: 0,
      yaw: 0.8,
      targetYaw: 0.8,
      speed: 0,
      baseSpeed: 0.55,
      activity: "idle",
      stateTimer: 2,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "sheep-2",
      species: "sheep",
      x: center[0] - 8,
      z: center[1] + 5,
      y: 0,
      yaw: 1.2,
      targetYaw: 1.2,
      speed: 0,
      baseSpeed: 0.55,
      activity: "grazing",
      stateTimer: 4,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "cow-1",
      species: "cow",
      x: center[0] + 5,
      z: center[1] - 4,
      y: 0,
      yaw: 2.4,
      targetYaw: 2.4,
      speed: 0,
      baseSpeed: 0.48,
      activity: "idle",
      stateTimer: 1.5,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "pig-1",
      species: "pig",
      x: center[0] - 2,
      z: center[1] - 8,
      y: 0,
      yaw: -0.5,
      targetYaw: -0.5,
      speed: 0,
      baseSpeed: 0.65,
      activity: "wandering",
      stateTimer: 3,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "chicken-1",
      species: "chicken",
      x: center[0] + 2,
      z: center[1] + 7,
      y: 0,
      yaw: 3.0,
      targetYaw: 3.0,
      speed: 0,
      baseSpeed: 0.85,
      activity: "idle",
      stateTimer: 0.5,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "wolf-1",
      species: "wolf",
      x: center[0] + 12,
      z: center[1] + 2,
      y: 0,
      yaw: 1.9,
      targetYaw: 1.9,
      speed: 0,
      baseSpeed: 0.9,
      activity: "idle",
      stateTimer: 2.8,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "cat-1",
      species: "cat",
      x: center[0] - 4,
      z: center[1] - 3,
      y: 0,
      yaw: -1.8,
      targetYaw: -1.8,
      speed: 0,
      baseSpeed: 0.8,
      activity: "resting",
      stateTimer: 3.2,
      isSleeping: false,
      isResting: true,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "horse-1",
      species: "horse",
      x: center[0] + 16,
      z: center[1] - 8,
      y: 0,
      yaw: 0.6,
      targetYaw: 0.6,
      speed: 0,
      baseSpeed: 1.15,
      activity: "grazing",
      stateTimer: 2.0,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
    {
      id: "horse-2",
      species: "horse",
      x: center[0] + 18,
      z: center[1] + 4,
      y: 0,
      yaw: -0.9,
      targetYaw: -0.9,
      speed: 0,
      baseSpeed: 1.15,
      activity: "idle",
      stateTimer: 3.5,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [center[0], center[1]],
      homeRadius: radius,
      alertness: 0,
    },
  ]);

  // Load saved pets on mount
  useEffect(() => {
    if (!seedId) return;
    const savedPets = loadWorldPets(seedId);
    animals.current.forEach((a) => {
      if (savedPets[a.id]) {
        a.pet = savedPets[a.id];
      }
    });
  }, [seedId]);

  // Taming & Pet interaction handler
  const handleAnimalInteract = (idx: number) => {
    const animal = animals.current[idx];
    if (!animal) return;

    if (!animal.pet) {
      // Tame the animal!
      const namePool = DEFAULT_PET_NAMES[animal.species] || ["Buddy"];
      const petName = namePool[Math.floor(Math.random() * namePool.length)];
      const personality = PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)] || "loyal";

      animal.pet = {
        id: animal.id,
        name: petName,
        species: animal.species,
        personality,
        isSitting: false,
        tameness: 1.0,
        favoriteFood: SPECIES_CONFIG[animal.species]?.favoriteFood ?? "Wheat",
      };
    } else {
      // Toggle sitting / following
      animal.pet.isSitting = !animal.pet.isSitting;
    }

    // Persist to world storage
    if (seedId) {
      const allPets = loadWorldPets(seedId);
      if (animal.pet) allPets[animal.id] = animal.pet;
      saveWorldPets(seedId, allPets);
    }
  };

  // Group and bone references for 60fps procedural animations
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const legRefs = useRef<([THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null])[]>([]);
  const headRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;

    // Simulation time of day (12 = noon, 0 = midnight, matching day-night progression)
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

    animals.current.forEach((a, idx) => {
      const g = groupRefs.current[idx];
      if (!g) return;

      const distToPlayer = Math.hypot(playerPos.x - a.x, playerPos.z - a.z);

      // --- Performance LOD Optimization ---
      // Distant creatures (> 75 blocks) update simplified physics every 4 frames
      if (distToPlayer > 75 && Math.floor(t * 60 + idx) % 4 !== 0) {
        return;
      }

      // Step autonomous behavioural AI
      stepAnimalEntity(a, ctx);

      // --- 3D Transformations & Animation ---
      g.position.set(a.x, a.y, a.z);
      g.rotation.y = -a.yaw + Math.PI / 2;

      const cfg = SPECIES_CONFIG[a.species] || SPECIES_CONFIG.sheep;
      const legs = legRefs.current[idx];
      const head = headRefs.current[idx];

      if (a.activity === "sitting") {
        // Lower rear posture for sitting (dogs, cats)
        g.position.y = a.y - 0.15;
        if (legs) {
          if (legs[0]) legs[0].rotation.x = 0;
          if (legs[1]) legs[1].rotation.x = 0;
          if (legs[2]) legs[2].rotation.x = 0.8;
          if (legs[3]) legs[3].rotation.x = 0.8;
        }
        if (head) {
          head.rotation.x = -0.15; // attentive head tilt up
          head.rotation.y = Math.sin(t * 1.5 + idx) * 0.15;
        }
      } else if (a.isSleeping) {
        // Sleeping / curled up posture
        g.position.y = a.y - 0.2;
        if (legs) {
          legs.forEach((l) => {
            if (l) l.rotation.x = 1.2;
          });
        }
        if (head) {
          head.rotation.x = 0.6; // head down resting on ground
          head.rotation.y = 0.2;
        }
      } else if (a.speed > 0) {
        // Leg swing based on species gait frequency
        const swing = Math.sin(t * cfg.gaitFrequency * (a.speed / cfg.baseSpeed)) * 0.48;
        if (legs) {
          if (legs[0]) legs[0].rotation.x = swing;
          if (legs[1]) legs[1].rotation.x = -swing;
          if (legs[2]) legs[2].rotation.x = -swing;
          if (legs[3]) legs[3].rotation.x = swing;
        }
        if (head) {
          head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0, dt * 5);
          head.rotation.y = Math.sin(t * 3 + idx) * 0.1;
        }
      } else {
        // Neutral legs
        if (legs) {
          legs.forEach((l) => {
            if (l) l.rotation.x = THREE.MathUtils.lerp(l.rotation.x, 0, dt * 8);
          });
        }

        if (head) {
          if (a.activity === "grazing" || a.eatTimer > 0) {
            // Head dips down to munch on grass
            head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0.48, dt * 4);
            head.rotation.y = Math.sin(t * 4 + idx) * 0.08;
          } else if (a.activity === "curious") {
            // Curious head cock towards player
            head.rotation.x = -0.1;
            head.rotation.y = Math.sin(t * 2) * 0.25;
          } else {
            // Natural idle head look
            head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0, dt * 4);
            head.rotation.y = Math.sin(t * 1.4 + idx * 2) * 0.22;
          }
        }
      }
    });
  });

  return (
    <group>
      {animals.current.map((a, i) => {
        const isPet = !!a.pet;

        return (
          <group
            key={a.id}
            ref={(el) => {
              groupRefs.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleAnimalInteract(i);
            }}
          >
            {a.species === "sheep" && (
              <SheepModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
            {a.species === "cow" && (
              <CowModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
            {a.species === "pig" && (
              <PigModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
            {a.species === "chicken" && (
              <ChickenModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
            {a.species === "wolf" && (
              <WolfModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
            {a.species === "cat" && (
              <CatModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
            {a.species === "horse" && (
              <HorseModel
                mats={mats}
                isPet={isPet}
                setHead={(h) => {
                  headRefs.current[i] = h;
                }}
                setLegs={(l) => {
                  legRefs.current[i] = l;
                }}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}

// -------------------------------------------------------------
// ANIMAL SUB-MODELS (Cubic Voxel Construction with Pet Accents)
// -------------------------------------------------------------

function SheepModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={0.75}>
      <mesh position={[0, 0.7, 0]} material={mats.fleece} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.75, 1.2]} />
      </mesh>
      {isPet && (
        <mesh position={[0, 0.72, 0.5]}>
          <boxGeometry args={[0.94, 0.1, 0.12]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.6} />
        </mesh>
      )}
      <group
        position={[0, 0.9, 0.65]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh position={[0, 0, 0.15]} material={mats.skin} castShadow>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
        </mesh>
        <mesh position={[0, 0.12, 0.05]} material={mats.fleece}>
          <boxGeometry args={[0.54, 0.35, 0.45]} />
        </mesh>
        <mesh position={[0.26, 0.05, 0.2]} material={mats.eyesDark}>
          <boxGeometry args={[0.04, 0.08, 0.08]} />
        </mesh>
        <mesh position={[-0.26, 0.05, 0.2]} material={mats.eyesDark}>
          <boxGeometry args={[0.04, 0.08, 0.08]} />
        </mesh>
      </group>
      {(
        [
          [-0.3, 0.25, 0.4, 0],
          [0.3, 0.25, 0.4, 1],
          [-0.3, 0.25, -0.4, 2],
          [0.3, 0.25, -0.4, 3],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.skin}
          castShadow
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.2, 0.5, 0.2]} />
        </mesh>
      ))}
    </group>
  );
}

function CowModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={0.85}>
      <mesh position={[0, 0.75, 0]} material={mats.cowBrown} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.8, 1.3]} />
      </mesh>
      {isPet && (
        <mesh position={[0, 0.8, 0.55]}>
          <boxGeometry args={[0.94, 0.12, 0.14]} />
          <meshStandardMaterial color="#10b981" roughness={0.6} />
        </mesh>
      )}
      <group
        position={[0, 1.0, 0.7]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh position={[0, 0, 0.15]} material={mats.cowBrown} castShadow>
          <boxGeometry args={[0.55, 0.55, 0.55]} />
        </mesh>
        <mesh position={[0, -0.12, 0.4]} material={mats.skin}>
          <boxGeometry args={[0.4, 0.25, 0.2]} />
        </mesh>
        <mesh position={[0.2, 0.08, 0.38]} material={mats.eyesDark}>
          <boxGeometry args={[0.07, 0.07, 0.04]} />
        </mesh>
        <mesh position={[-0.2, 0.08, 0.38]} material={mats.eyesDark}>
          <boxGeometry args={[0.07, 0.07, 0.04]} />
        </mesh>
        <mesh position={[0.3, 0.32, 0.1]} material={mats.horn}>
          <boxGeometry args={[0.1, 0.2, 0.1]} />
        </mesh>
        <mesh position={[-0.3, 0.32, 0.1]} material={mats.horn}>
          <boxGeometry args={[0.1, 0.2, 0.1]} />
        </mesh>
      </group>
      {(
        [
          [-0.3, 0.25, 0.45, 0],
          [0.3, 0.25, 0.45, 1],
          [-0.3, 0.25, -0.45, 2],
          [0.3, 0.25, -0.45, 3],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.cowBrown}
          castShadow
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.22, 0.5, 0.22]} />
        </mesh>
      ))}
    </group>
  );
}

function PigModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={0.7}>
      <mesh position={[0, 0.6, 0]} material={mats.pigPink} castShadow receiveShadow>
        <boxGeometry args={[0.85, 0.7, 1.1]} />
      </mesh>
      <group
        position={[0, 0.75, 0.6]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh position={[0, 0, 0.15]} material={mats.pigPink} castShadow>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
        </mesh>
        <mesh position={[0, -0.06, 0.42]} material={mats.pigPink}>
          <boxGeometry args={[0.3, 0.2, 0.15]} />
        </mesh>
        <mesh position={[0.18, 0.1, 0.38]} material={mats.eyesDark}>
          <boxGeometry args={[0.06, 0.06, 0.04]} />
        </mesh>
        <mesh position={[-0.18, 0.1, 0.38]} material={mats.eyesDark}>
          <boxGeometry args={[0.06, 0.06, 0.04]} />
        </mesh>
      </group>
      {(
        [
          [-0.28, 0.2, 0.35, 0],
          [0.28, 0.2, 0.35, 1],
          [-0.28, 0.2, -0.35, 2],
          [0.28, 0.2, -0.35, 3],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.pigPink}
          castShadow
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.2, 0.4, 0.2]} />
        </mesh>
      ))}
    </group>
  );
}

function ChickenModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={0.5}>
      <mesh position={[0, 0.45, 0]} material={mats.chickenWhite} castShadow>
        <boxGeometry args={[0.45, 0.45, 0.55]} />
      </mesh>
      <group
        position={[0, 0.7, 0.25]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh material={mats.chickenWhite} castShadow>
          <boxGeometry args={[0.3, 0.4, 0.3]} />
        </mesh>
        <mesh position={[0, -0.05, 0.2]} material={mats.chickenBeak}>
          <boxGeometry args={[0.15, 0.12, 0.2]} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.14, 0.14]} />
          <meshStandardMaterial color="#cc1111" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.18, 0.14]} material={mats.chickenComb}>
          <boxGeometry args={[0.1, 0.15, 0.12]} />
        </mesh>
        <mesh position={[0.14, 0.08, 0.16]} material={mats.eyesDark}>
          <boxGeometry args={[0.05, 0.05, 0.04]} />
        </mesh>
        <mesh position={[-0.14, 0.08, 0.16]} material={mats.eyesDark}>
          <boxGeometry args={[0.05, 0.05, 0.04]} />
        </mesh>
      </group>
      {(
        [
          [-0.12, 0.15, 0, 0],
          [0.12, 0.15, 0, 1],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.chickenBeak}
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.08, 0.3, 0.08]} />
        </mesh>
      ))}
    </group>
  );
}

function WolfModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={0.65}>
      <mesh position={[0, 0.55, 0]} material={mats.wolfGrey} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.55, 1.0]} />
      </mesh>
      {/* Red collar for tamed pet wolf/dog */}
      {isPet && (
        <mesh position={[0, 0.6, 0.42]} material={mats.wolfCollar}>
          <boxGeometry args={[0.64, 0.12, 0.14]} />
        </mesh>
      )}
      <group
        position={[0, 0.8, 0.45]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh position={[0, 0, 0.1]} material={mats.wolfGrey} castShadow>
          <boxGeometry args={[0.42, 0.42, 0.42]} />
        </mesh>
        <mesh position={[0.12, 0.08, 0.32]} material={mats.eyesDark}>
          <boxGeometry args={[0.07, 0.07, 0.04]} />
        </mesh>
        <mesh position={[-0.12, 0.08, 0.32]} material={mats.eyesDark}>
          <boxGeometry args={[0.07, 0.07, 0.04]} />
        </mesh>
        <mesh position={[0, -0.06, 0.35]} material={mats.wolfSnout}>
          <boxGeometry args={[0.22, 0.18, 0.3]} />
        </mesh>
        <mesh position={[0.15, 0.26, 0.08]} material={mats.wolfGrey}>
          <boxGeometry args={[0.1, 0.15, 0.1]} />
        </mesh>
        <mesh position={[-0.15, 0.26, 0.08]} material={mats.wolfGrey}>
          <boxGeometry args={[0.1, 0.15, 0.1]} />
        </mesh>
      </group>
      {(
        [
          [-0.2, 0.22, 0.35, 0],
          [0.2, 0.22, 0.35, 1],
          [-0.2, 0.22, -0.35, 2],
          [0.2, 0.22, -0.35, 3],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.wolfGrey}
          castShadow
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.16, 0.45, 0.16]} />
        </mesh>
      ))}
    </group>
  );
}

function CatModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={0.55}>
      <mesh position={[0, 0.4, 0]} material={mats.catGinger} castShadow>
        <boxGeometry args={[0.45, 0.4, 0.8]} />
      </mesh>
      {/* Blue collar for pet cat */}
      {isPet && (
        <mesh position={[0, 0.44, 0.35]} material={mats.catCollar}>
          <boxGeometry args={[0.48, 0.08, 0.1]} />
        </mesh>
      )}
      <group
        position={[0, 0.6, 0.4]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh material={mats.catGinger} castShadow>
          <boxGeometry args={[0.35, 0.35, 0.35]} />
        </mesh>
        <mesh position={[0.1, 0.06, 0.18]} material={mats.eyesDark}>
          <boxGeometry args={[0.06, 0.06, 0.03]} />
        </mesh>
        <mesh position={[-0.1, 0.06, 0.18]} material={mats.eyesDark}>
          <boxGeometry args={[0.06, 0.06, 0.03]} />
        </mesh>
        <mesh position={[0, -0.05, 0.2]} material={mats.catWhite}>
          <boxGeometry args={[0.18, 0.14, 0.12]} />
        </mesh>
        <mesh position={[0.12, 0.22, 0.05]} material={mats.catGinger}>
          <boxGeometry args={[0.09, 0.12, 0.08]} />
        </mesh>
        <mesh position={[-0.12, 0.22, 0.05]} material={mats.catGinger}>
          <boxGeometry args={[0.09, 0.12, 0.08]} />
        </mesh>
      </group>
      {(
        [
          [-0.15, 0.18, 0.28, 0],
          [0.15, 0.18, 0.28, 1],
          [-0.15, 0.18, -0.28, 2],
          [0.15, 0.18, -0.28, 3],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.catGinger}
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.12, 0.36, 0.12]} />
        </mesh>
      ))}
    </group>
  );
}

function HorseModel({
  mats,
  isPet,
  setHead,
  setLegs,
}: {
  mats: any;
  isPet?: boolean;
  setHead: (g: THREE.Group | null) => void;
  setLegs: (legs: [THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]) => void;
}) {
  const legsRef = useRef<[THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null, THREE.Mesh | null]>([
    null,
    null,
    null,
    null,
  ]);

  return (
    <group scale={1.0}>
      <mesh position={[0, 0.9, 0]} material={mats.horseBrown} castShadow receiveShadow>
        <boxGeometry args={[0.75, 0.9, 1.6]} />
      </mesh>
      {/* Saddle for tamed mount */}
      {isPet && (
        <mesh position={[0, 1.0, 0.05]} material={mats.horseSaddle}>
          <boxGeometry args={[0.78, 0.14, 0.6]} />
        </mesh>
      )}
      <mesh position={[0, 1.3, 0.72]} material={mats.horseBrown} castShadow>
        <boxGeometry args={[0.45, 0.7, 0.4]} />
      </mesh>
      <group
        position={[0, 1.65, 1.0]}
        ref={(el) => {
          setHead(el);
        }}
      >
        <mesh position={[0, 0, 0.1]} material={mats.horseBrown} castShadow>
          <boxGeometry args={[0.38, 0.5, 0.65]} />
        </mesh>
        <mesh position={[0, -0.18, 0.4]} material={mats.horseDark}>
          <boxGeometry args={[0.3, 0.26, 0.26]} />
        </mesh>
        <mesh position={[0.08, -0.22, 0.54]}>
          <boxGeometry args={[0.07, 0.07, 0.04]} />
          <meshStandardMaterial color="#1a0a06" roughness={0.8} />
        </mesh>
        <mesh position={[-0.08, -0.22, 0.54]}>
          <boxGeometry args={[0.07, 0.07, 0.04]} />
          <meshStandardMaterial color="#1a0a06" roughness={0.8} />
        </mesh>
        <mesh position={[0.2, 0.08, 0.3]} material={mats.eyesDark}>
          <boxGeometry args={[0.07, 0.09, 0.05]} />
        </mesh>
        <mesh position={[-0.2, 0.08, 0.3]} material={mats.eyesDark}>
          <boxGeometry args={[0.07, 0.09, 0.05]} />
        </mesh>
        <mesh position={[0.14, 0.32, -0.08]} material={mats.horseBrown}>
          <boxGeometry args={[0.1, 0.22, 0.1]} />
        </mesh>
        <mesh position={[-0.14, 0.32, -0.08]} material={mats.horseBrown}>
          <boxGeometry args={[0.1, 0.22, 0.1]} />
        </mesh>
        <mesh position={[0, 0.28, 0.0]} material={mats.horseMane}>
          <boxGeometry args={[0.16, 0.24, 0.16]} />
        </mesh>
      </group>
      <mesh position={[0, 1.44, 0.68]} material={mats.horseMane}>
        <boxGeometry args={[0.14, 0.52, 0.42]} />
      </mesh>
      <mesh position={[0, 1.0, -0.88]} material={mats.horseMane}>
        <boxGeometry args={[0.16, 0.65, 0.16]} />
      </mesh>
      {(
        [
          [-0.28, 0.42, 0.52, 0],
          [0.28, 0.42, 0.52, 1],
          [-0.28, 0.42, -0.52, 2],
          [0.28, 0.42, -0.52, 3],
        ] as [number, number, number, number][]
      ).map(([x, y, z, idx]) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          material={mats.horseBrown}
          castShadow
          ref={(el) => {
            legsRef.current[idx] = el;
            setLegs(legsRef.current);
          }}
        >
          <boxGeometry args={[0.2, 0.84, 0.2]} />
        </mesh>
      ))}
      {([-0.28, 0.28] as number[]).flatMap((x) =>
        ([0.52, -0.52] as number[]).map((z, j) => (
          <mesh key={`${x}-${j}`} position={[x, 0.04, z]} material={mats.horseHoof}>
            <boxGeometry args={[0.22, 0.12, 0.22]} />
          </mesh>
        )),
      )}
    </group>
  );
}
