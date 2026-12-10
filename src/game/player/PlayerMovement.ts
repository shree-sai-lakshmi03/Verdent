/** Pure player physics: camera-relative movement + axis-separated voxel collision. */
import {
  AIR_ACCEL,
  FLY_ACCEL,
  GRAVITY,
  JUMP_VELOCITY,
  PLAYER_HALF_WIDTH,
  PLAYER_HEIGHT,
  TERMINAL_VELOCITY,
  WALK_ACCEL,
  WALK_SPEED,
} from "@/game/engine/GameConfig";

export type SolidFn = (x: number, y: number, z: number) => boolean;

export interface PlayerBody {
  x: number; // feet centre
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  onGround: boolean;
  flying: boolean;
}

export interface MoveInput {
  forward: number; // -1..1
  strafe: number; // -1..1 (right positive)
  up: boolean;
  down: boolean;
}

export function createBody(x: number, y: number, z: number, flying = true): PlayerBody {
  return { x, y, z, vx: 0, vy: 0, vz: 0, onGround: false, flying };
}

const EPS = 1e-3;

/** True if the body's AABB overlaps any solid block. */
export function overlapsSolid(b: PlayerBody, isSolid: SolidFn): boolean {
  const x0 = Math.floor(b.x - PLAYER_HALF_WIDTH + EPS);
  const x1 = Math.floor(b.x + PLAYER_HALF_WIDTH - EPS);
  const y0 = Math.floor(b.y + EPS);
  const y1 = Math.floor(b.y + PLAYER_HEIGHT - EPS);
  const z0 = Math.floor(b.z - PLAYER_HALF_WIDTH + EPS);
  const z1 = Math.floor(b.z + PLAYER_HALF_WIDTH - EPS);
  for (let y = y0; y <= y1; y++)
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (isSolid(x, y, z)) return true;
  return false;
}

/** Push the body upward until it is free (spawn inside a tree, etc). */
export function resolveStuck(b: PlayerBody, isSolid: SolidFn, maxLift = 40): void {
  for (let i = 0; i < maxLift && overlapsSolid(b, isSolid); i++) b.y = Math.floor(b.y) + 1;
}

function moveAxis(b: PlayerBody, axis: 0 | 1 | 2, delta: number, isSolid: SolidFn): void {
  if (delta === 0) return;
  if (axis === 0) b.x += delta;
  else if (axis === 1) b.y += delta;
  else b.z += delta;
  if (!overlapsSolid(b, isSolid)) return;

  if (axis === 0) {
    b.x = delta > 0
      ? Math.floor(b.x + PLAYER_HALF_WIDTH) - PLAYER_HALF_WIDTH - EPS
      : Math.floor(b.x - PLAYER_HALF_WIDTH) + 1 + PLAYER_HALF_WIDTH + EPS;
    b.vx = 0;
  } else if (axis === 1) {
    if (delta > 0) {
      b.y = Math.floor(b.y + PLAYER_HEIGHT) - PLAYER_HEIGHT - EPS;
    } else {
      b.y = Math.floor(b.y) + 1;
      b.onGround = true;
    }
    b.vy = 0;
  } else {
    b.z = delta > 0
      ? Math.floor(b.z + PLAYER_HALF_WIDTH) - PLAYER_HALF_WIDTH - EPS
      : Math.floor(b.z - PLAYER_HALF_WIDTH) + 1 + PLAYER_HALF_WIDTH + EPS;
    b.vz = 0;
  }
}

/**
 * Advance the body by dt seconds. `yaw` is the camera yaw (0 = looking toward -Z).
 * `flySpeed` is the creative flight speed in blocks/second.
 */
export function stepPlayer(
  b: PlayerBody,
  input: MoveInput,
  yaw: number,
  dt: number,
  flySpeed: number,
  isSolid: SolidFn,
): void {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  let wx = fx * input.forward + rx * input.strafe;
  let wz = fz * input.forward + rz * input.strafe;
  const len = Math.hypot(wx, wz);
  if (len > 1) {
    wx /= len;
    wz /= len;
  }

  if (b.flying) {
    const k = 1 - Math.exp(-FLY_ACCEL * dt);
    const vy = ((input.up ? 1 : 0) - (input.down ? 1 : 0)) * flySpeed * 0.75;
    b.vx += (wx * flySpeed - b.vx) * k;
    b.vz += (wz * flySpeed - b.vz) * k;
    b.vy += (vy - b.vy) * k;
  } else {
    const k = 1 - Math.exp(-(b.onGround ? WALK_ACCEL : AIR_ACCEL) * dt);
    b.vx += (wx * WALK_SPEED - b.vx) * k;
    b.vz += (wz * WALK_SPEED - b.vz) * k;
    if (input.up && b.onGround) b.vy = JUMP_VELOCITY;
    b.vy = Math.max(-TERMINAL_VELOCITY, b.vy - GRAVITY * dt);
  }

  const dx = b.vx * dt;
  const dy = b.vy * dt;
  const dz = b.vz * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.4));
  b.onGround = false;
  for (let i = 0; i < steps; i++) {
    moveAxis(b, 1, dy / steps, isSolid);
    moveAxis(b, 0, dx / steps, isSolid);
    moveAxis(b, 2, dz / steps, isSolid);
  }
  // Flying players land and switch to walking only when they choose to (F / double-space).
  if (b.flying && b.onGround) b.vy = 0;
}
