/** Deterministic seed helpers. Pure functions: no Math.random at module scope. */

/** Hash any string (e.g. a user-entered seed) to an unsigned 32-bit integer. */
export function hashSeed(input: string): number {
  let h = 1779033703 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Small fast seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer-coordinate hash → [0, 1). Stable for a given seed. */
export function hash2(seed: number, x: number, z: number): number {
  let h = seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function hash3(seed: number, x: number, y: number, z: number): number {
  return hash2(seed ^ Math.imul(y | 0, 2246822519), x, z);
}

/** A fresh random seed string. Call only from event handlers / effects. */
export function randomSeedString(): string {
  return String(Math.floor(Math.random() * 9_000_000_000) + 1_000_000_000);
}
