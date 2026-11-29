/** Core engine-level constants shared by client and (later) server. */

/** Internal render resolution (landscape). */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;

/** World tile size in pixels. */
export const TILE_SIZE = 16;

/** Fixed logic rate, independent of render frame rate. */
export const LOGIC_HZ = 60;

/** Frame deltas above this are clamped (tab switch, debugger pause). */
export const MAX_FRAME_DELTA_MS = 250;

/** Upper bound of logic steps run in a single frame (avoids the "spiral of death"). */
export const MAX_STEPS_PER_FRAME = 8;

/** Default seed used when none is given (dev / debugging). */
export const DEFAULT_SEED = 'alaa';
