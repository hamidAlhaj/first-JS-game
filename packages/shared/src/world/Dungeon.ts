import type { LevelNumber } from '../config/levels';
import type { TileGrid } from './TileGrid';

/** maze / final: level 6 (icy maze rooms between the guardian arena and the final room). mini: pyramid mini-boss room. */
export type RoomType = 'start' | 'combat' | 'chest' | 'exit' | 'boss' | 'maze' | 'final' | 'mini';
export type Direction = 'n' | 's' | 'e' | 'w';

/** Opening in a room's wall where a corridor connects; closed with Barrier tiles when locked. */
export interface DoorData {
  dir: Direction;
  /** Neighbouring room through this door. */
  toRoomId: string;
  /** Tiles in the room's wall line (col, row). */
  tiles: readonly (readonly [number, number])[];
}

/** Static description of one room (never changes during play). */
export interface RoomData {
  id: string;
  type: RoomType;
  /** Position in the layout grid (for the minimap). */
  gx: number;
  gy: number;
  /** Floor interior, inclusive tile bounds. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  doors: DoorData[];
  /** Combat rooms: how many waves (seeded at generation). 0 otherwise. */
  waves: number;
  /** Mini-boss rooms: the enemy id waiting inside. */
  miniBoss?: string;
  /** Position in the climb (pyramid chain), 0 = bottom. */
  climb?: number;
  /** Hand-drawn maps: tiles (col, row) where wave monsters walk in (else the doors and wall middles). */
  spawns?: [number, number][];
}

/** A whole generated level: everything needed to rebuild it exactly on another machine. */
export interface Dungeon {
  seed: string;
  level: LevelNumber;
  grid: TileGrid;
  rooms: RoomData[];
  startRoomId: string;
  /** Layout size in cells (minimap). */
  layoutW: number;
  layoutH: number;
}

export function roomCenterPx(room: RoomData, tileSize: number): { x: number; y: number } {
  return {
    x: ((room.x0 + room.x1 + 1) / 2) * tileSize,
    y: ((room.y0 + room.y1 + 1) / 2) * tileSize,
  };
}

/** True if the point (px) is inside the room's floor area, shrunk by `inset` px. */
export function pointInRoom(room: RoomData, tileSize: number, x: number, y: number, inset = 0): boolean {
  return (
    x >= room.x0 * tileSize + inset &&
    x <= (room.x1 + 1) * tileSize - inset &&
    y >= room.y0 * tileSize + inset &&
    y <= (room.y1 + 1) * tileSize - inset
  );
}
