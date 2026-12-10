import { CHUNK_SIZE, WORLD_HEIGHT } from "@/game/engine/GameConfig";

/** A 16 x WORLD_HEIGHT x 16 column of block ids. Index order: x fastest, then z, then y. */
export class Chunk {
  readonly blocks = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT);

  constructor(
    readonly cx: number,
    readonly cz: number,
  ) {}

  static index(x: number, y: number, z: number): number {
    return (y * CHUNK_SIZE + z) * CHUNK_SIZE + x;
  }

  get(x: number, y: number, z: number): number {
    if (y < 0 || y >= WORLD_HEIGHT) return 0;
    return this.blocks[Chunk.index(x, y, z)]!;
  }

  set(x: number, y: number, z: number, id: number): void {
    if (y < 0 || y >= WORLD_HEIGHT) return;
    this.blocks[Chunk.index(x, y, z)] = id;
  }
}
