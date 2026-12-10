/**
 * Pure TypeScript entity AI simulation for VERDANT:
 * Animals with species-specific wander, grazing, rest/sleep, player proximity reaction,
 * Pet taming, following, sitting, personality traits,
 * Villagers with 24h daily schedules (home, workplace, public space, evening gatherings, sleep),
 * Social interactions (turning to face each other, talking gestures),
 * Child villagers (smaller, playing, running, tag/gathering).
 *
 * Runs without React dependencies and has full unit-test coverage.
 */

import type {
  AnimalEntity,
  AnimalSpecies,
  EntityActivity,
  PetData,
  PetPersonality,
  VillagerEntity,
} from "./EntityTypes";

export interface SimulationContext {
  dt: number;
  timeOfDay: number; // 0 to 24 (e.g. 12 = noon, 0/24 = midnight, 6 = dawn, 18 = dusk)
  playerPos?: { x: number; y: number; z: number };
  isSolidAt?: (x: number, y: number, z: number) => boolean;
  terrainHeightAt: (x: number, z: number) => number;
}

// Species personality & movement profiles
export const SPECIES_CONFIG: Record<
  AnimalSpecies,
  {
    baseSpeed: number;
    runSpeed: number;
    gaitFrequency: number;
    canBeTamed: boolean;
    favoriteFood: string;
    fearDistance: number; // Distance at which animal turns/steps back if startled
    curiosityDistance: number; // Distance at which animal looks curiously at player
    grazeFrequency: number; // Chance to graze when idle
    sleepHours: [number, number]; // e.g. [21, 5] = 9pm to 5am
  }
> = {
  sheep: {
    baseSpeed: 0.55,
    runSpeed: 0.95,
    gaitFrequency: 6.5,
    canBeTamed: true,
    favoriteFood: "Wheat",
    fearDistance: 3.5,
    curiosityDistance: 7.0,
    grazeFrequency: 0.65,
    sleepHours: [21, 5],
  },
  cow: {
    baseSpeed: 0.48,
    runSpeed: 0.85,
    gaitFrequency: 5.5,
    canBeTamed: true,
    favoriteFood: "Wheat",
    fearDistance: 2.8,
    curiosityDistance: 6.0,
    grazeFrequency: 0.6,
    sleepHours: [22, 5],
  },
  pig: {
    baseSpeed: 0.65,
    runSpeed: 1.1,
    gaitFrequency: 7.5,
    canBeTamed: true,
    favoriteFood: "Carrot",
    fearDistance: 4.0,
    curiosityDistance: 6.5,
    grazeFrequency: 0.5,
    sleepHours: [21, 6],
  },
  chicken: {
    baseSpeed: 0.85,
    runSpeed: 1.35,
    gaitFrequency: 11.0,
    canBeTamed: true,
    favoriteFood: "Seeds",
    fearDistance: 4.5,
    curiosityDistance: 5.0,
    grazeFrequency: 0.7,
    sleepHours: [20, 5],
  },
  wolf: {
    baseSpeed: 0.9,
    runSpeed: 1.6,
    gaitFrequency: 8.5,
    canBeTamed: true,
    favoriteFood: "Bone",
    fearDistance: 2.0,
    curiosityDistance: 9.0,
    grazeFrequency: 0.1,
    sleepHours: [1, 5], // Nocturnal prowler, sleeps late
  },
  cat: {
    baseSpeed: 0.8,
    runSpeed: 1.4,
    gaitFrequency: 9.0,
    canBeTamed: true,
    favoriteFood: "Fish",
    fearDistance: 5.0,
    curiosityDistance: 8.0,
    grazeFrequency: 0.05,
    sleepHours: [10, 16], // Cats nap during midday / afternoon!
  },
  horse: {
    baseSpeed: 1.15,
    runSpeed: 2.2,
    gaitFrequency: 7.0,
    canBeTamed: true,
    favoriteFood: "Apple",
    fearDistance: 3.5,
    curiosityDistance: 8.5,
    grazeFrequency: 0.55,
    sleepHours: [22, 4],
  },
};

/** Normalize angle difference to -PI .. +PI */
export function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** Check if current hour is within sleep time */
export function isHourInSleepRange(hour: number, [sleepStart, sleepEnd]: [number, number]): boolean {
  if (sleepStart > sleepEnd) {
    // Crosses midnight, e.g. 21 to 5
    return hour >= sleepStart || hour < sleepEnd;
  }
  return hour >= sleepStart && hour < sleepEnd;
}

/** Turn angle smoothly towards target */
export function stepTurn(current: number, target: number, turnRate: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  return current + Math.sign(diff) * Math.min(Math.abs(diff), turnRate * dt);
}

/** Check if target ground has steep obstruction */
export function checkGroundTraversable(
  x: number,
  z: number,
  terrainHeightAt: (x: number, z: number) => number,
  currentY: number,
  maxStepHeight = 1.3,
): boolean {
  const nextY = terrainHeightAt(Math.round(x), Math.round(z));
  return Math.abs(nextY - currentY) <= maxStepHeight;
}

// -------------------------------------------------------------
// ANIMAL SIMULATION
// -------------------------------------------------------------

export function stepAnimalEntity(animal: AnimalEntity, ctx: SimulationContext): void {
  const cfg = SPECIES_CONFIG[animal.species] || SPECIES_CONFIG.sheep;
  const { dt, timeOfDay, playerPos, terrainHeightAt } = ctx;

  const currentTerrainY = terrainHeightAt(Math.round(animal.x), Math.round(animal.z));
  animal.y = currentTerrainY + 0.05; // Snap firmly on ground

  // Distance to player
  let distToPlayer = 999;
  let angleToPlayer = 0;
  if (playerPos) {
    const dx = playerPos.x - animal.x;
    const dz = playerPos.z - animal.z;
    distToPlayer = Math.hypot(dx, dz);
    angleToPlayer = Math.atan2(dz, dx);
  }

  // --- PET BEHAVIOUR ---
  if (animal.pet) {
    stepPetAnimal(animal, distToPlayer, angleToPlayer, ctx);
    return;
  }

  // Check if night/sleep time
  const isSleepingHour = isHourInSleepRange(timeOfDay, cfg.sleepHours);
  if (isSleepingHour && distToPlayer > 4) {
    animal.activity = "sleeping";
    animal.isSleeping = true;
    animal.isResting = true;
    animal.speed = 0;
    return;
  }
  animal.isSleeping = false;

  // Player proximity reactions for untamed wild creatures
  if (distToPlayer < cfg.fearDistance && animal.species !== "wolf" && animal.species !== "horse") {
    // Startled/Fleeing away from player
    animal.activity = "fleeing";
    animal.targetYaw = angleToPlayer + Math.PI; // Run directly away
    animal.speed = cfg.runSpeed;
    animal.stateTimer = 1.8;
  } else if (distToPlayer < cfg.curiosityDistance && animal.activity === "idle") {
    // Curious glance towards player
    animal.activity = "curious";
    animal.targetYaw = angleToPlayer;
    animal.speed = 0;
    animal.stateTimer = 1.5;
  }

  // State machine progression
  animal.stateTimer -= dt;

  if (animal.stateTimer <= 0) {
    // Choose next activity based on species
    const roll = Math.random();
    if (roll < cfg.grazeFrequency) {
      animal.activity = "grazing";
      animal.stateTimer = 3 + Math.random() * 4;
      animal.speed = 0;
      animal.isResting = false;
    } else if (roll < 0.8) {
      animal.activity = "wandering";
      animal.stateTimer = 2.5 + Math.random() * 4.5;
      animal.speed = cfg.baseSpeed * (0.8 + Math.random() * 0.4);
      animal.targetYaw = animal.yaw + (Math.random() - 0.5) * 2.5;
      animal.isResting = false;
    } else {
      animal.activity = "resting";
      animal.stateTimer = 3 + Math.random() * 4;
      animal.speed = 0;
      animal.isResting = true;
    }
  }

  // Turn naturally
  animal.yaw = stepTurn(animal.yaw, animal.targetYaw, 3.2, dt);

  // Movement execution
  if (animal.speed > 0) {
    const nextX = animal.x + Math.cos(animal.yaw) * animal.speed * dt;
    const nextZ = animal.z + Math.sin(animal.yaw) * animal.speed * dt;

    // Obstacle and steep slope avoidance
    const canWalk = checkGroundTraversable(nextX, nextZ, terrainHeightAt, animal.y);
    const distFromHome = Math.hypot(nextX - animal.homeArea[0], nextZ - animal.homeArea[1]);

    if (!canWalk || distFromHome > animal.homeRadius) {
      // Steer back towards home area
      animal.targetYaw = Math.atan2(animal.homeArea[1] - animal.z, animal.homeArea[0] - animal.x);
    } else {
      animal.x = nextX;
      animal.z = nextZ;
    }
  }
}

function stepPetAnimal(
  animal: AnimalEntity,
  distToPlayer: number,
  angleToPlayer: number,
  ctx: SimulationContext,
): void {
  const { dt, terrainHeightAt } = ctx;
  const pet = animal.pet!;
  const cfg = SPECIES_CONFIG[animal.species] || SPECIES_CONFIG.wolf;

  // Pet sitting command / state
  if (pet.isSitting) {
    animal.activity = "sitting";
    animal.speed = 0;
    animal.isResting = true;
    // Turn slightly towards player if close
    if (distToPlayer < 6) {
      animal.targetYaw = angleToPlayer;
      animal.yaw = stepTurn(animal.yaw, animal.targetYaw, 2.5, dt);
    }
    return;
  }

  animal.isResting = false;

  // Personality adjustments
  let followSpeed = cfg.runSpeed;
  let followMinDist = 2.2;
  let followMaxDist = 6.0;

  if (pet.personality === "playful") {
    followMinDist = 1.8;
    followSpeed *= 1.15;
  } else if (pet.personality === "calm") {
    followMinDist = 3.0;
    followSpeed *= 0.9;
  } else if (pet.personality === "adventurous") {
    followMaxDist = 8.5;
  }

  if (distToPlayer > followMaxDist) {
    // Pet needs to catch up to player!
    animal.activity = "following_player";
    animal.targetYaw = angleToPlayer;
    animal.speed = followSpeed;
    animal.yaw = stepTurn(animal.yaw, animal.targetYaw, 4.5, dt);

    const nextX = animal.x + Math.cos(animal.yaw) * animal.speed * dt;
    const nextZ = animal.z + Math.sin(animal.yaw) * animal.speed * dt;
    if (checkGroundTraversable(nextX, nextZ, terrainHeightAt, animal.y, 1.6)) {
      animal.x = nextX;
      animal.z = nextZ;
    } else {
      // Small obstacle nudge
      animal.targetYaw += 0.5;
    }
  } else if (distToPlayer > followMinDist) {
    // Gentle walk alongside
    animal.activity = "following_player";
    animal.targetYaw = angleToPlayer;
    animal.speed = cfg.baseSpeed;
    animal.yaw = stepTurn(animal.yaw, animal.targetYaw, 3.5, dt);

    animal.x += Math.cos(animal.yaw) * animal.speed * dt;
    animal.z += Math.sin(animal.yaw) * animal.speed * dt;
  } else {
    // Close to player: stop, look around, idle or sit
    animal.activity = "idle";
    animal.speed = 0;
    animal.targetYaw = angleToPlayer;
    animal.yaw = stepTurn(animal.yaw, animal.targetYaw, 2.5, dt);
  }
}

// -------------------------------------------------------------
// VILLAGER ROUTINE & SOCIAL SIMULATION
// -------------------------------------------------------------

/**
 * 24-Hour Villager Schedules:
 * 06:00 - 08:00 : Wake up, walk to workplace / farm
 * 08:00 - 12:00 : Work at workplace (farming, blacksmithing, reading/teaching)
 * 12:00 - 13:30 : Lunch & stroll along village roads
 * 13:30 - 17:00 : Work afternoon shift
 * 17:00 - 20:30 : Social hour! Gather at village well / public square, face each other, gesture
 * 20:30 - 06:00 : Return home and sleep inside houses
 */
export function getVillagerScheduledActivity(
  villager: VillagerEntity,
  hour: number,
): { activity: EntityActivity; targetPos: [number, number]; speedMultiplier: number } {
  if (villager.isChild) {
    // Children schedule: play, run in public square, follow parents, sleep earlier
    if (hour >= 20 || hour < 6.5) {
      return { activity: "sleeping", targetPos: villager.homePos, speedMultiplier: 0.8 };
    }
    if (hour >= 11 && hour <= 18) {
      return { activity: "playing", targetPos: villager.publicPos, speedMultiplier: 1.4 }; // Kids run while playing!
    }
    return { activity: "socializing", targetPos: villager.publicPos, speedMultiplier: 1.0 };
  }

  // Adult routine
  if (hour >= 20.5 || hour < 6.0) {
    return { activity: "sleeping", targetPos: villager.homePos, speedMultiplier: 0.75 };
  }
  if (hour >= 6.0 && hour < 8.0) {
    return { activity: "walking_to_job", targetPos: villager.workPos, speedMultiplier: 1.0 };
  }
  if (hour >= 8.0 && hour < 12.0) {
    return { activity: "working", targetPos: villager.workPos, speedMultiplier: 0.4 };
  }
  if (hour >= 12.0 && hour < 13.5) {
    return { activity: "socializing", targetPos: villager.publicPos, speedMultiplier: 0.8 };
  }
  if (hour >= 13.5 && hour < 17.5) {
    return { activity: "working", targetPos: villager.workPos, speedMultiplier: 0.4 };
  }
  // 17.5 to 20.5
  return { activity: "socializing", targetPos: villager.publicPos, speedMultiplier: 0.8 };
}

export function stepVillagerEntity(
  villager: VillagerEntity,
  otherVillagers: VillagerEntity[],
  ctx: SimulationContext,
): void {
  const { dt, timeOfDay, terrainHeightAt } = ctx;

  const currentY = terrainHeightAt(Math.round(villager.x), Math.round(villager.z));
  villager.y = currentY + 0.05;

  const routine = getVillagerScheduledActivity(villager, timeOfDay);
  villager.activity = routine.activity;

  const baseSpeed = villager.isChild ? 1.05 : 0.8;
  const targetX = routine.targetPos[0];
  const targetZ = routine.targetPos[1];
  const distToTarget = Math.hypot(targetX - villager.x, targetZ - villager.z);

  // Social interactions (Turn to face neighbors, talk & gesture)
  let nearbyPartner: VillagerEntity | null = null;
  let minPartnerDist = 999;
  for (const other of otherVillagers) {
    if (other.id === villager.id) continue;
    const d = Math.hypot(other.x - villager.x, other.z - villager.z);
    if (d < 3.2 && d < minPartnerDist) {
      minPartnerDist = d;
      nearbyPartner = other;
    }
  }

  // Update gesture timer
  villager.gestureTimer -= dt;
  if (villager.gestureTimer <= 0) {
    villager.gestureTimer = 2.0 + Math.random() * 3.5;
    if (villager.activity === "socializing" || villager.activity === "playing") {
      const gestures: ("wave" | "talk" | "nod")[] = ["talk", "nod", "wave"];
      villager.gestureType = gestures[Math.floor(Math.random() * gestures.length)];
    } else if (villager.activity === "working") {
      villager.gestureType = "work";
    } else {
      villager.gestureType = undefined;
    }
  }

  if (villager.activity === "sleeping") {
    // Sleep at home
    if (distToTarget > 1.2) {
      // Walking home
      villager.speed = baseSpeed * routine.speedMultiplier;
      villager.targetYaw = Math.atan2(targetZ - villager.z, targetX - villager.x);
    } else {
      villager.speed = 0;
      villager.gestureType = undefined;
      return;
    }
  } else if (villager.activity === "socializing" && nearbyPartner && distToTarget < 4.0) {
    // Face each other and talk!
    const angleToPartner = Math.atan2(nearbyPartner.z - villager.z, nearbyPartner.x - villager.x);
    villager.targetYaw = angleToPartner;
    villager.speed = 0; // Stand and converse
  } else if (distToTarget > 2.0) {
    // Traveling to destination (workplace, public space, road)
    villager.speed = baseSpeed * routine.speedMultiplier;
    villager.targetYaw = Math.atan2(targetZ - villager.z, targetX - villager.x);
  } else {
    // At destination: gentle wander / work around local area
    villager.stateTimer -= dt;
    if (villager.stateTimer <= 0) {
      villager.stateTimer = 2.5 + Math.random() * 4.0;
      if (villager.isChild && villager.activity === "playing") {
        // Kids tag & chase!
        villager.speed = baseSpeed * routine.speedMultiplier;
        villager.targetYaw = (Math.random() - 0.5) * Math.PI * 2;
      } else {
        // Short stop or small step
        villager.speed = Math.random() > 0.4 ? baseSpeed * 0.4 : 0;
        villager.targetYaw = villager.yaw + (Math.random() - 0.5) * 1.5;
      }
    }
  }

  // Smooth turn
  villager.yaw = stepTurn(villager.yaw, villager.targetYaw, 3.0, dt);

  // Advance position with obstacle avoidance
  if (villager.speed > 0) {
    const nextX = villager.x + Math.cos(villager.yaw) * villager.speed * dt;
    const nextZ = villager.z + Math.sin(villager.yaw) * villager.speed * dt;

    if (checkGroundTraversable(nextX, nextZ, terrainHeightAt, villager.y, 1.2)) {
      villager.x = nextX;
      villager.z = nextZ;
    } else {
      // Step around obstacle
      villager.targetYaw += 0.8;
    }
  }
}
