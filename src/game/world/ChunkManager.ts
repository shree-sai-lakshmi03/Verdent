import * as THREE from "three";
import { SOLID } from "@/game/blocks/BlockRegistry";
import { CHUNK_SIZE, MESH_BUDGET_MS, WORLD_HEIGHT } from "@/game/engine/GameConfig";
import { meshVolume, paddedIndex, VOLUME_SIZE } from "@/game/rendering/ChunkMesher";
import { chunkKey, worldToChunk, worldToLocal } from "@/utils/coordinates";
import type { Chunk } from "./Chunk";
import type { WorldGenerator } from "./WorldGenerator";

/**
 * Streams chunks around a moving point: generates block data, meshes chunks whose
 * neighbours are ready (nearest first, within a per-frame time budget), and unloads
 * distant meshes and data. Owns all chunk geometries and disposes them.
 */
export class ChunkManager {
  private readonly chunks = new Map<string, Chunk>();
  private readonly meshes = new Map<string, THREE.Mesh | null>();
  private readonly volume = new Uint8Array(VOLUME_SIZE);
  private order: [number, number][] = [];
  private orderKey = "";
  private frame = 0;
  castShadow = true;

  constructor(
    readonly generator: WorldGenerator,
    private readonly material: THREE.Material,
    private readonly group: THREE.Group,
    private readonly seedId?: string,
  ) {}

  private getOrGenerate(cx: number, cz: number): Chunk {
    const key = chunkKey(cx, cz);
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = this.generator.generateChunk(cx, cz);
      // Apply persisted player diffs if available
      if (this.seedId && typeof window !== "undefined") {
        try {
          const diffRaw = localStorage.getItem(`verdant_world_diff_${this.seedId}`);
          if (diffRaw) {
            const diff = JSON.parse(diffRaw);
            if (diff && diff.edits) {
              const startX = cx * CHUNK_SIZE;
              const startZ = cz * CHUNK_SIZE;
              for (const [posStr, blockId] of Object.entries(diff.edits)) {
                const parts = posStr.split(",").map(Number);
                const ex = parts[0]!;
                const ey = parts[1]!;
                const ez = parts[2]!;
                if (ex >= startX && ex < startX + CHUNK_SIZE && ez >= startZ && ez < startZ + CHUNK_SIZE) {
                  const lx = ex - startX;
                  const lz = ez - startZ;
                  chunk.set(lx, ey, lz, blockId as number);
                }
              }
            }
          }
        } catch {
          // ignore corrupted local diff
        }
      }
      this.chunks.set(key, chunk);
    }
    return chunk;
  }

  /** Call once per frame with the viewer position. */
  update(px: number, pz: number, radius: number, budgetMs = MESH_BUDGET_MS): void {
    const ccx = worldToChunk(px);
    const ccz = worldToChunk(pz);
    const key = `${ccx},${ccz},${radius}`;
    if (key !== this.orderKey) {
      this.orderKey = key;
      const list: [number, number, number][] = [];
      const r2 = (radius + 0.5) * (radius + 0.5);
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const d = dx * dx + dz * dz;
          if (d <= r2) list.push([ccx + dx, ccz + dz, d]);
        }
      }
      list.sort((a, b) => a[2] - b[2]);
      this.order = list.map(([x, z]) => [x, z]);
    }

    const start = performance.now();
    for (const [cx, cz] of this.order) {
      const k = chunkKey(cx, cz);
      if (this.meshes.has(k)) continue;
      if (performance.now() - start > budgetMs) break;
      this.buildMesh(cx, cz, k);
    }

    if (++this.frame % 30 === 0) this.unloadFar(ccx, ccz, radius);
  }

  private buildMesh(cx: number, cz: number, key: string): void {
    // Fill the padded volume from this chunk and its 8 neighbours.
    const neighbours: Chunk[] = [];
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) neighbours.push(this.getOrGenerate(cx + dx, cz + dz));
    }
    const vol = this.volume;
    for (let z = -1; z <= CHUNK_SIZE; z++) {
      const nz = z < 0 ? 0 : z >= CHUNK_SIZE ? 2 : 1;
      const lz = (z + CHUNK_SIZE) % CHUNK_SIZE;
      for (let x = -1; x <= CHUNK_SIZE; x++) {
        const nx = x < 0 ? 0 : x >= CHUNK_SIZE ? 2 : 1;
        const lx = (x + CHUNK_SIZE) % CHUNK_SIZE;
        const src = neighbours[nz * 3 + nx]!;
        for (let y = 0; y < WORLD_HEIGHT; y++) vol[paddedIndex(x, y, z)] = src.get(lx, y, lz);
      }
    }

    const ox = cx * CHUNK_SIZE;
    const oz = cz * CHUNK_SIZE;
    const data = meshVolume(vol, ox, oz, this.generator.seed);
    if (data.faceCount === 0) {
      this.meshes.set(key, null);
      return;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(data.normals, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(data.uvs, 2));
    geo.setAttribute("color", new THREE.BufferAttribute(data.colors, 3));
    geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();

    const mesh = new THREE.Mesh(geo, this.material);
    mesh.position.set(ox, 0, oz);
    mesh.castShadow = this.castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.name = `chunk:${key}`;
    this.group.add(mesh);
    this.meshes.set(key, mesh);
  }

  private unloadFar(ccx: number, ccz: number, radius: number): void {
    const meshLimit = (radius + 1.5) * (radius + 1.5);
    const dataLimit = (radius + 3) * (radius + 3);
    for (const [key, mesh] of this.meshes) {
      const [cx = 0, cz = 0] = key.split(",").map(Number);
      const d = (cx - ccx) ** 2 + (cz - ccz) ** 2;
      if (d > meshLimit) {
        if (mesh) {
          this.group.remove(mesh);
          mesh.geometry.dispose();
        }
        this.meshes.delete(key);
      }
    }
    for (const [key, chunk] of this.chunks) {
      const d = (chunk.cx - ccx) ** 2 + (chunk.cz - ccz) ** 2;
      if (d > dataLimit) this.chunks.delete(key);
    }
  }

  setCastShadow(on: boolean): void {
    if (on === this.castShadow) return;
    this.castShadow = on;
    for (const mesh of this.meshes.values()) if (mesh) mesh.castShadow = on;
  }

  /** Fraction (0..1) of chunks within `radius` of the point that have been meshed. */
  readyFraction(px: number, pz: number, radius: number): number {
    const ccx = worldToChunk(px);
    const ccz = worldToChunk(pz);
    let total = 0;
    let done = 0;
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dz * dz > (radius + 0.5) ** 2) continue;
        total++;
        if (this.meshes.has(chunkKey(ccx + dx, ccz + dz))) done++;
      }
    }
    return total === 0 ? 1 : done / total;
  }

  getBlock(x: number, y: number, z: number): number {
    if (y < 0 || y >= WORLD_HEIGHT) return 0;
    const chunk = this.chunks.get(chunkKey(worldToChunk(x), worldToChunk(z)));
    if (!chunk) return -1;
    return chunk.get(worldToLocal(x), Math.floor(y), worldToLocal(z));
  }

  setBlock(x: number, y: number, z: number, id: number): boolean {
    if (y < 0 || y >= WORLD_HEIGHT) return false;
    const cx = worldToChunk(x);
    const cz = worldToChunk(z);
    const key = chunkKey(cx, cz);
    const chunk = this.getOrGenerate(cx, cz);
    const lx = worldToLocal(x);
    const lz = worldToLocal(z);
    chunk.set(lx, Math.floor(y), lz, id);

    // Re-mesh chunk and any affected border neighbors
    this.rebuildMesh(cx, cz);
    if (lx === 0) this.rebuildMesh(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.rebuildMesh(cx + 1, cz);
    if (lz === 0) this.rebuildMesh(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.rebuildMesh(cx, cz + 1);
    return true;
  }

  private rebuildMesh(cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    const oldMesh = this.meshes.get(key);
    if (oldMesh) {
      this.group.remove(oldMesh);
      oldMesh.geometry.dispose();
      this.meshes.delete(key);
    }
    this.buildMesh(cx, cz, key);
  }

  /** Solid test for physics. Unloaded areas fall back to the generator's heightmap. */
  isSolid = (x: number, y: number, z: number): boolean => {
    if (y < 0) return true;
    if (y >= WORLD_HEIGHT) return false;
    const id = this.getBlock(x, y, z);
    if (id === -1) return y <= this.generator.terrain.heightAt(x, z);
    return SOLID[id] === 1;
  };

  stats() {
    let meshed = 0;
    let faces = 0;
    for (const m of this.meshes.values()) {
      if (!m) continue;
      meshed++;
      faces += (m.geometry.index?.count ?? 0) / 6;
    }
    return { dataChunks: this.chunks.size, meshedChunks: meshed, faces };
  }

  dispose(): void {
    for (const mesh of this.meshes.values()) {
      if (!mesh) continue;
      this.group.remove(mesh);
      mesh.geometry.dispose();
    }
    this.meshes.clear();
    this.chunks.clear();
  }
}
