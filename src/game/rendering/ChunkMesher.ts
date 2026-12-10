/**
 * Culled-face chunk mesher with per-vertex ambient occlusion. Pure TS (no three.js),
 * so it can move to a worker later. Input is a padded volume: the chunk plus a one-block
 * border copied from its neighbours, so border faces cull correctly.
 */
import { BLOCK } from "@/game/blocks/BlockTypes";
import { OPAQUE, TILE_BOTTOM, TILE_SIDE, TILE_TOP } from "@/game/blocks/BlockRegistry";
import { CHUNK_SIZE, WORLD_HEIGHT } from "@/game/engine/GameConfig";
import { hash3 } from "@/utils/seed";
import { tileRect } from "./TextureAtlas";

export const PAD = CHUNK_SIZE + 2;
export const VOLUME_SIZE = PAD * PAD * WORLD_HEIGHT;

/** x, z in -1..CHUNK_SIZE; y in 0..WORLD_HEIGHT-1. */
export function paddedIndex(x: number, y: number, z: number): number {
  return (y * PAD + (z + 1)) * PAD + (x + 1);
}

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
  faceCount: number;
}

type V3 = [number, number, number];
interface Face {
  n: V3;
  u: V3;
  v: V3;
  o: V3;
  tile: "top" | "side" | "bottom";
}

// Each face: normal n, tangents u × v = n (so corners wind counter-clockwise), origin o.
const FACES: Face[] = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], o: [1, 0, 1], tile: "side" },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], o: [0, 0, 0], tile: "side" },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0], o: [0, 1, 0], tile: "top" },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], o: [0, 0, 0], tile: "bottom" },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], o: [0, 0, 1], tile: "side" },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], o: [1, 0, 0], tile: "side" },
];
const CORNERS: [number, number][] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const AO_LEVELS = [0.42, 0.62, 0.82, 1];

export function meshVolume(volume: Uint8Array, originX = 0, originZ = 0, seed = 0): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  let faceCount = 0;

  const opaqueAt = (x: number, y: number, z: number): number => {
    if (y < 0) return 1;
    if (y >= WORLD_HEIGHT) return 0;
    return OPAQUE[volume[paddedIndex(x, y, z)]!]!;
  };

  const ao: [number, number, number, number] = [0, 0, 0, 0];

  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let z = 0; z < CHUNK_SIZE; z++) {
      for (let x = 0; x < CHUNK_SIZE; x++) {
        const id = volume[paddedIndex(x, y, z)]!;
        if (id === BLOCK.AIR) continue;
        const tint = 0.95 + hash3(seed, originX + x, y, originZ + z) * 0.07;

        for (const f of FACES) {
          const bx = x + f.n[0];
          const by = y + f.n[1];
          const bz = z + f.n[2];
          if (opaqueAt(bx, by, bz)) continue;

          const tile = f.tile === "top" ? TILE_TOP[id]! : f.tile === "bottom" ? TILE_BOTTOM[id]! : TILE_SIDE[id]!;
          const [u0, v0, u1, v1] = tileRect(tile);
          const base = positions.length / 3;

          for (let k = 0; k < 4; k++) {
            const [cu, cv] = CORNERS[k]!;
            const su = cu * 2 - 1;
            const sv = cv * 2 - 1;
            const s1 = opaqueAt(bx + f.u[0] * su, by + f.u[1] * su, bz + f.u[2] * su);
            const s2 = opaqueAt(bx + f.v[0] * sv, by + f.v[1] * sv, bz + f.v[2] * sv);
            const c = opaqueAt(
              bx + f.u[0] * su + f.v[0] * sv,
              by + f.u[1] * su + f.v[1] * sv,
              bz + f.u[2] * su + f.v[2] * sv,
            );
            ao[k] = s1 && s2 ? 0 : 3 - (s1 + s2 + c);

            positions.push(
              x + f.o[0] + f.u[0] * cu + f.v[0] * cv,
              y + f.o[1] + f.u[1] * cu + f.v[1] * cv,
              z + f.o[2] + f.u[2] * cu + f.v[2] * cv,
            );
            normals.push(f.n[0], f.n[1], f.n[2]);
            uvs.push(u0 + (u1 - u0) * cu, v0 + (v1 - v0) * cv);
            const b = AO_LEVELS[ao[k]!]! * tint;
            colors.push(b, b, b);
          }

          // Split the quad along the diagonal that keeps AO gradients symmetric.
          if (ao[0] + ao[2] >= ao[1] + ao[3]) {
            indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
          } else {
            indices.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          }
          faceCount++;
        }
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    colors: new Float32Array(colors),
    indices: new Uint32Array(indices),
    faceCount,
  };
}
