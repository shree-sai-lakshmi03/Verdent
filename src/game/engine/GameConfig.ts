/** Engine-wide constants. Tune feel here, not inline. */

export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 96;
export const SEA_LEVEL = 30;
export const FLAT_GROUND_LEVEL = 20;

/** Water surface sits just under the top of the sea-level block. */
export const WATER_SURFACE_Y = SEA_LEVEL + 0.88;

// Player body
export const PLAYER_HALF_WIDTH = 0.3;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_EYE = 1.62;

// Movement feel
export const WALK_SPEED = 4.6;
export const FLY_ACCEL = 9; // exponential approach rate toward target velocity
export const WALK_ACCEL = 14;
export const AIR_ACCEL = 3;
export const GRAVITY = 30;
export const JUMP_VELOCITY = 8.6;
export const TERMINAL_VELOCITY = 50;
export const MOUSE_BASE = 0.0022;
export const DOUBLE_TAP_MS = 300;

// Streaming
export const MESH_BUDGET_MS = 6;
export const INITIAL_LOAD_RADIUS = 2;
