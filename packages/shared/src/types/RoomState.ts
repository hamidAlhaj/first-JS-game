import type { ChestContent } from '../config/dungeon';

/** idle (not yet fought) → active (locked, waves running) → cleared. Non-combat rooms start cleared. */
export type RoomPhase = 'idle' | 'active' | 'cleared';

/** Live, serializable state of one room. Static layout lives in RoomData. */
export interface RoomState {
  roomId: string;
  visited: boolean;
  phase: RoomPhase;
  /** Waves already started (1-based count). */
  wave: number;
  /** Seconds until the next wave spawns (while active). */
  waveTimer: number;
  /** Enemies of the current wave still in the world. */
  enemyIds: string[];
  /** Boss room: the boss's id while it lives, and where it was last seen. */
  bossId: string | null;
  bossX: number;
  bossY: number;
}

export interface ChestState {
  id: string;
  roomId: string;
  x: number;
  y: number;
  opened: boolean;
  /** What it held, once opened (for the renderer / HUD). */
  content: ChestContent | null;
}

export interface PortalState {
  roomId: string;
  x: number;
  y: number;
  /** Set when a player stepped in (the level is over). */
  used: boolean;
}
