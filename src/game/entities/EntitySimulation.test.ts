import { describe, expect, it } from "vitest";
import {
  isHourInSleepRange,
  normalizeAngle,
  stepAnimalEntity,
  stepVillagerEntity,
  getVillagerScheduledActivity,
  SPECIES_CONFIG,
  type SimulationContext,
} from "./EntitySimulation";
import type { AnimalEntity, VillagerEntity } from "./EntityTypes";

describe("EntitySimulation - Angles & Sleep", () => {
  it("normalizes angles correctly", () => {
    expect(normalizeAngle(0)).toBeCloseTo(0);
    expect(normalizeAngle(Math.PI * 3)).toBeCloseTo(Math.PI);
    expect(normalizeAngle(-Math.PI * 3)).toBeCloseTo(-Math.PI);
  });

  it("checks overnight sleep ranges correctly", () => {
    expect(isHourInSleepRange(22, [21, 5])).toBe(true);
    expect(isHourInSleepRange(2, [21, 5])).toBe(true);
    expect(isHourInSleepRange(12, [21, 5])).toBe(false);
    expect(isHourInSleepRange(13, [10, 16])).toBe(true); // Cat afternoon nap
    expect(isHourInSleepRange(8, [10, 16])).toBe(false);
  });
});

describe("EntitySimulation - Animal AI", () => {
  const mockContext: SimulationContext = {
    dt: 0.1,
    timeOfDay: 12, // midday
    playerPos: { x: 100, y: 10, z: 100 }, // far away
    terrainHeightAt: (_x, _z) => 10,
  };

  it("advances animals and stays grounded", () => {
    const sheep: AnimalEntity = {
      id: "sheep-1",
      species: "sheep",
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      targetYaw: 0,
      speed: 0.6,
      baseSpeed: 0.6,
      activity: "wandering",
      stateTimer: 2,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [0, 0],
      homeRadius: 20,
      alertness: 0,
    };

    stepAnimalEntity(sheep, mockContext);
    expect(sheep.y).toBeCloseTo(10.05); // grounded
    expect(sheep.x).toBeGreaterThan(0); // moved along yaw 0
  });

  it("reacts with fear when player approaches timid animals", () => {
    const chicken: AnimalEntity = {
      id: "chicken-1",
      species: "chicken",
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      targetYaw: 0,
      speed: 0,
      baseSpeed: 0.85,
      activity: "idle",
      stateTimer: 2,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [0, 0],
      homeRadius: 20,
      alertness: 0,
    };

    const nearContext: SimulationContext = {
      ...mockContext,
      playerPos: { x: 1, y: 10, z: 0 }, // Very close! (dist = 1 < fearDistance 4.5)
    };

    stepAnimalEntity(chicken, nearContext);
    expect(chicken.activity).toBe("fleeing");
    expect(chicken.speed).toBe(SPECIES_CONFIG.chicken.runSpeed);
  });

  it("pets follow player when not sitting", () => {
    const dog: AnimalEntity = {
      id: "dog-1",
      species: "wolf",
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      targetYaw: 0,
      speed: 0,
      baseSpeed: 0.9,
      activity: "idle",
      stateTimer: 2,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [0, 0],
      homeRadius: 20,
      alertness: 0,
      pet: {
        id: "pet-1",
        name: "Buddy",
        species: "wolf",
        personality: "loyal",
        isSitting: false,
        tameness: 1,
        favoriteFood: "Bone",
      },
    };

    const playerNear: SimulationContext = {
      ...mockContext,
      playerPos: { x: 8, y: 10, z: 0 }, // distance 8 > followMaxDist 6
    };

    stepAnimalEntity(dog, playerNear);
    expect(dog.activity).toBe("following_player");
    expect(dog.speed).toBeGreaterThan(0);
    expect(dog.x).toBeGreaterThan(0);
  });

  it("pets stay put when sitting", () => {
    const cat: AnimalEntity = {
      id: "cat-1",
      species: "cat",
      x: 5,
      y: 0,
      z: 5,
      yaw: 0,
      targetYaw: 0,
      speed: 0,
      baseSpeed: 0.8,
      activity: "idle",
      stateTimer: 2,
      isSleeping: false,
      isResting: false,
      eatTimer: 0,
      homeArea: [5, 5],
      homeRadius: 20,
      alertness: 0,
      pet: {
        id: "pet-2",
        name: "Whiskers",
        species: "cat",
        personality: "calm",
        isSitting: true,
        tameness: 1,
        favoriteFood: "Fish",
      },
    };

    stepAnimalEntity(cat, mockContext);
    expect(cat.activity).toBe("sitting");
    expect(cat.speed).toBe(0);
    expect(cat.x).toBe(5);
    expect(cat.z).toBe(5);
  });
});

describe("EntitySimulation - Villager Routines & Social", () => {
  const villager: VillagerEntity = {
    id: "v-1",
    name: "Thomas",
    profession: "Farmer",
    isChild: false,
    robeColor: "farmer",
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    targetYaw: 0,
    speed: 0,
    activity: "idle",
    stateTimer: 2,
    homePos: [10, 10],
    workPos: [-15, -15],
    publicPos: [0, 0],
    gestureTimer: 1,
  };

  it("schedules sleep at night, work in morning, and social in evening", () => {
    expect(getVillagerScheduledActivity(villager, 23).activity).toBe("sleeping");
    expect(getVillagerScheduledActivity(villager, 9).activity).toBe("working");
    expect(getVillagerScheduledActivity(villager, 18).activity).toBe("socializing");
  });

  it("child villagers play during daytime", () => {
    const child: VillagerEntity = {
      ...villager,
      id: "child-1",
      isChild: true,
      profession: "Child",
    };
    expect(getVillagerScheduledActivity(child, 14).activity).toBe("playing");
  });

  it("nearby villagers face each other during social time", () => {
    const v1: VillagerEntity = {
      ...villager,
      x: 0,
      z: 0,
      activity: "socializing",
    };
    const v2: VillagerEntity = {
      ...villager,
      id: "v-2",
      x: 2,
      z: 0,
      activity: "socializing",
    };

    const eveningContext: SimulationContext = {
      dt: 0.1,
      timeOfDay: 18.5, // 6:30 PM
      terrainHeightAt: () => 10,
    };

    stepVillagerEntity(v1, [v2], eveningContext);
    // Angle from (0,0) to (2,0) is 0
    expect(v1.targetYaw).toBeCloseTo(0, 1);
    expect(v1.speed).toBe(0); // Pauses to talk
  });
});
