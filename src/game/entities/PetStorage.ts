import type { PetData } from "./EntityTypes";

const PET_STORAGE_PREFIX = "verdant_pets_";

export function loadWorldPets(worldId: string): Record<string, PetData> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(`${PET_STORAGE_PREFIX}${worldId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveWorldPets(worldId: string, pets: Record<string, PetData>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${PET_STORAGE_PREFIX}${worldId}`, JSON.stringify(pets));
  } catch {
    // ignore
  }
}

export function saveSinglePet(worldId: string, pet: PetData): void {
  const all = loadWorldPets(worldId);
  all[pet.id] = pet;
  saveWorldPets(worldId, all);
}
