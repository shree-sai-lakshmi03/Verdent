/**
 * Entity Types & Living Creature State Definitions for VERDANT
 */

export type AnimalSpecies = "sheep" | "cow" | "pig" | "chicken" | "wolf" | "cat" | "horse";

export type EntityActivity =
  | "idle"
  | "wandering"
  | "grazing"
  | "resting"
  | "sleeping"
  | "fleeing"
  | "curious"
  | "following_player"
  | "sitting"
  | "working"
  | "walking_to_job"
  | "walking_home"
  | "socializing"
  | "playing";

export type PetPersonality = "playful" | "loyal" | "calm" | "adventurous" | "cautious";

export interface PetData {
  id: string;
  name: string;
  species: AnimalSpecies;
  ownerId?: string;
  personality: PetPersonality;
  isSitting: boolean;
  tameness: number; // 0 to 1
  favoriteFood: string;
  loveTimer?: number; // preparation for breeding
}

export interface AnimalEntity {
  id: string;
  species: AnimalSpecies;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetYaw: number;
  speed: number;
  baseSpeed: number;
  activity: EntityActivity;
  stateTimer: number;
  isSleeping: boolean;
  isResting: boolean;
  eatTimer: number;
  pet?: PetData;
  homeArea: [number, number];
  homeRadius: number;
  alertness: number; // reaction to player
}

export interface VillagerRoutineSlot {
  startHour: number; // 0 to 24
  endHour: number;
  activity: EntityActivity;
  targetPos: [number, number];
  description: string;
}

export interface VillagerEntity {
  id: string;
  name: string;
  profession: "Farmer" | "Librarian" | "Blacksmith" | "Child";
  isChild: boolean;
  robeColor: "farmer" | "librarian" | "blacksmith";
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetYaw: number;
  speed: number;
  activity: EntityActivity;
  stateTimer: number;
  homePos: [number, number];
  workPos: [number, number];
  publicPos: [number, number];
  socialTargetId?: string;
  gestureTimer: number;
  gestureType?: "wave" | "talk" | "nod" | "work";
}
