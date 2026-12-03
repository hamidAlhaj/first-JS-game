import { DUNGEON } from '../config/dungeon';
import { TILE_SIZE } from '../config/game';
import { getLevel } from '../config/levels';
import type { LevelNumber } from '../config/levels';
import type { Direction, DoorData, Dungeon, RoomData, RoomType } from './Dungeon';
import { TileType, createTileGrid, getTile, setTile } from './TileGrid';

/**
 * Hand-drawn levels made with the free Tiled map editor (https://www.mapeditor.org), saved as JSON
 * (docs/MAP_EDITING.md). Pure data → Dungeon, so the Phase 2 server can load the same files.
 *
 * Layers:
 *  - tile layer `tiles` (tileset `logic`): 1 floor, 2 wall, 3 ice, 4 lava, 5 stairs; empty = wall.
 *  - object layer `rooms`: one rectangle per room, in the order the player walks through them;
 *    class/type = start | combat | chest | exit | boss | mini | final | maze;
 *    properties: `waves` (combat), `miniBoss` (mini, else the level's list is used in order).
 *  - object layer `spawns` (optional): points where wave monsters walk in (inside a room, at its edge).
 * Doors are found automatically: floor tiles in a room's wall line.
 */
export interface TiledProperty {
  name: string;
  type?: string;
  value: unknown;
}

export interface TiledObject {
  id: number;
  name?: string;
  type?: string;
  class?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  point?: boolean;
  properties?: TiledProperty[];
  [key: string]: unknown;
}

export interface TiledLayer {
  type: 'tilelayer' | 'objectgroup' | string;
  name: string;
  width?: number;
  height?: number;
  data?: number[];
  objects?: TiledObject[];
  [key: string]: unknown;
}

export interface TiledMap {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  orientation?: string;
  infinite?: boolean;
  layers: TiledLayer[];
  tilesets?: { firstgid: number; source?: string; name?: string }[];
  [key: string]: unknown;
}

/** Tile ids of the `logic` tileset (1-based, as Tiled numbers them in the file with firstgid 1). */
export const MAP_TILE = { floor: 1, wall: 2, ice: 3, lava: 4, stairs: 5 } as const;

const FROM_MAP: Readonly<Record<number, TileType>> = { 1: TileType.Floor, 2: TileType.Wall, 3: TileType.Ice, 4: TileType.Lava, 5: TileType.Stairs };
const ROOM_TYPES: readonly RoomType[] = ['start', 'combat', 'chest', 'exit', 'boss', 'mini', 'final', 'maze'];

function prop(o: TiledObject, name: string): unknown {
  return o.properties?.find((p) => p.name === name)?.value;
}

/** Builds a Dungeon from a Tiled map. Throws a readable Error when the file is not usable. */
export function dungeonFromTiled(map: TiledMap, seed: string, level: LevelNumber): Dungeon {
  const cfg = getLevel(level);
  const tiles = map.layers.find((l) => l.type === 'tilelayer' && l.name === 'tiles');
  const roomLayer = map.layers.find((l) => l.type === 'objectgroup' && l.name === 'rooms');
  if (!tiles?.data || !roomLayer?.objects) throw new Error('map needs a tile layer "tiles" and an object layer "rooms"');
  if (map.infinite) throw new Error('map must not be infinite');
  const cols = map.width;
  const rows = map.height;
  if (tiles.data.length !== cols * rows) throw new Error('tile layer size does not match the map');
  const firstgid = map.tilesets?.[0]?.firstgid ?? 1;
  const tw = map.tilewidth;
  const th = map.tileheight;

  const grid = createTileGrid(cols, rows, TILE_SIZE, TileType.Wall);
  tiles.data.forEach((gid, i) => {
    const id = gid === 0 ? 0 : (gid & 0x1fffffff) - firstgid + 1; // strip Tiled's flip flags
    setTile(grid, i % cols, Math.floor(i / cols), FROM_MAP[id] ?? TileType.Wall);
  });
  // a closed border, whatever was drawn
  for (let c = 0; c < cols; c++) {
    setTile(grid, c, 0, TileType.Wall);
    setTile(grid, c, rows - 1, TileType.Wall);
  }
  for (let r = 0; r < rows; r++) {
    setTile(grid, 0, r, TileType.Wall);
    setTile(grid, cols - 1, r, TileType.Wall);
  }

  const minis = [...cfg.miniBosses];
  const rooms: RoomData[] = roomLayer.objects
    .filter((o) => !o.point && (o.width ?? 0) > 0)
    .map((o, i) => {
      const type = (o.class || o.type || 'combat') as RoomType;
      if (!ROOM_TYPES.includes(type)) throw new Error(`room ${o.id}: unknown type "${type}"`);
      const x0 = Math.max(1, Math.round(o.x / tw));
      const y0 = Math.max(1, Math.round(o.y / th));
      const x1 = Math.min(cols - 2, Math.round((o.x + (o.width ?? 0)) / tw) - 1);
      const y1 = Math.min(rows - 2, Math.round((o.y + (o.height ?? 0)) / th) - 1);
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const waves = Number(prop(o, 'waves'));
      const mini = prop(o, 'miniBoss');
      return {
        id: `room_${i}`,
        type,
        gx: Math.floor(cx / DUNGEON.cellTiles),
        gy: Math.floor(cy / DUNGEON.cellTiles),
        x0,
        y0,
        x1,
        y1,
        doors: [],
        waves: type === 'combat' ? (Number.isFinite(waves) && waves > 0 ? Math.floor(waves) : cfg.wavesMin || 1) : 0,
        climb: i,
        ...(type === 'mini' ? { miniBoss: typeof mini === 'string' && mini ? mini : minis.shift() } : {}),
      };
    });
  if (!rooms.some((r) => r.type === 'start')) throw new Error('map needs a "start" room');
  if (cfg.end === 'boss' && !rooms.some((r) => r.type === 'boss')) throw new Error(`level ${level} needs a "boss" room`);

  // spawn points: wave monsters walk in here (each room keeps the ones inside it)
  const spawnLayer = map.layers.find((l) => l.type === 'objectgroup' && l.name === 'spawns');
  for (const o of spawnLayer?.objects ?? []) {
    const c = Math.floor(o.x / tw);
    const r = Math.floor(o.y / th);
    const room = rooms.find((rm) => c >= rm.x0 && c <= rm.x1 && r >= rm.y0 && r <= rm.y1);
    if (room) (room.spawns ??= []).push([c, r]);
  }

  for (const room of rooms) room.doors = findDoors(grid, room, rooms);
  const start = rooms.find((r) => r.type === 'start') ?? rooms[0];
  return {
    seed,
    level,
    grid,
    rooms,
    startRoomId: start?.id ?? 'room_0',
    layoutW: Math.max(1, Math.ceil(cols / DUNGEON.cellTiles)),
    layoutH: Math.max(1, Math.ceil(rows / DUNGEON.cellTiles)),
  };
}

const walkable = (t: TileType): boolean => t !== TileType.Wall && t !== TileType.Barrier;

function inRoom(r: RoomData, c: number, row: number): boolean {
  return c >= r.x0 && c <= r.x1 && row >= r.y0 && row <= r.y1;
}

/** Openings in the room's wall line, grouped per side, each linked to the room its corridor reaches. */
function findDoors(grid: Dungeon['grid'], room: RoomData, rooms: readonly RoomData[]): DoorData[] {
  const sides: { dir: Direction; cells: [number, number][]; out: [number, number] }[] = [
    { dir: 'n', cells: [], out: [0, -1] },
    { dir: 's', cells: [], out: [0, 1] },
    { dir: 'w', cells: [], out: [-1, 0] },
    { dir: 'e', cells: [], out: [1, 0] },
  ];
  for (let c = room.x0; c <= room.x1; c++) {
    sides[0]?.cells.push([c, room.y0 - 1]);
    sides[1]?.cells.push([c, room.y1 + 1]);
  }
  for (let r = room.y0; r <= room.y1; r++) {
    sides[2]?.cells.push([room.x0 - 1, r]);
    sides[3]?.cells.push([room.x1 + 1, r]);
  }
  const doors: DoorData[] = [];
  for (const side of sides) {
    let run: (readonly [number, number])[] = [];
    const flush = (): void => {
      if (run.length) doors.push({ dir: side.dir, toRoomId: reach(grid, room, rooms, run[Math.floor(run.length / 2)] as readonly [number, number], side.out), tiles: run });
      run = [];
    };
    for (const [c, r] of side.cells) {
      if (walkable(getTile(grid, c, r))) run.push([c, r] as const);
      else flush();
    }
    flush();
  }
  return doors;
}

/** Flood-fills along the corridor from a door until another room's floor is reached ('' = none). */
function reach(grid: Dungeon['grid'], from: RoomData, rooms: readonly RoomData[], door: readonly [number, number], out: readonly [number, number]): string {
  const start: [number, number] = [door[0] + out[0], door[1] + out[1]];
  const seen = new Set<number>([door[1] * grid.cols + door[0]]);
  const queue: [number, number][] = [start];
  while (queue.length) {
    const [c, r] = queue.shift() as [number, number];
    const k = r * grid.cols + c;
    if (seen.has(k) || !walkable(getTile(grid, c, r))) continue;
    seen.add(k);
    if (inRoom(from, c, r)) continue;
    const hit = rooms.find((rm) => rm !== from && inRoom(rm, c, r));
    if (hit) return hit.id;
    if (seen.size > grid.cols * grid.rows) break;
    queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return '';
}

/** The other way: a generated Dungeon as a Tiled map (templates for the designer, scripts/export-maps.ts). */
export function dungeonToTiled(d: Dungeon): TiledMap {
  const g = d.grid;
  const TO_MAP: Readonly<Record<number, number>> = {
    [TileType.Floor]: MAP_TILE.floor,
    [TileType.Wall]: MAP_TILE.wall,
    [TileType.Barrier]: MAP_TILE.floor,
    [TileType.Ice]: MAP_TILE.ice,
    [TileType.Lava]: MAP_TILE.lava,
    [TileType.Stairs]: MAP_TILE.stairs,
  };
  const ts = 16; // pixels per tile in the editor
  return {
    type: 'map',
    version: '1.10',
    tiledversion: '1.10.2',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: g.cols,
    height: g.rows,
    tilewidth: ts,
    tileheight: ts,
    nextlayerid: 4,
    nextobjectid: d.rooms.length + 1,
    tilesets: [{ firstgid: 1, source: 'logic.tsj' }],
    layers: [
      { id: 1, type: 'tilelayer', name: 'tiles', width: g.cols, height: g.rows, x: 0, y: 0, opacity: 1, visible: true, data: g.tiles.map((t) => TO_MAP[t] ?? MAP_TILE.wall) },
      {
        id: 2,
        type: 'objectgroup',
        name: 'rooms',
        draworder: 'index',
        opacity: 1,
        visible: true,
        x: 0,
        y: 0,
        objects: d.rooms.map((r, i) => ({
          id: i + 1,
          name: r.miniBoss ?? r.type,
          type: r.type,
          class: r.type,
          x: r.x0 * ts,
          y: r.y0 * ts,
          width: (r.x1 - r.x0 + 1) * ts,
          height: (r.y1 - r.y0 + 1) * ts,
          rotation: 0,
          visible: true,
          properties: [
            ...(r.type === 'combat' ? [{ name: 'waves', type: 'int', value: r.waves }] : []),
            ...(r.miniBoss ? [{ name: 'miniBoss', type: 'string', value: r.miniBoss }] : []),
          ],
        })),
      },
      { id: 3, type: 'objectgroup', name: 'spawns', draworder: 'index', opacity: 1, visible: true, x: 0, y: 0, objects: [] },
    ],
  };
}
