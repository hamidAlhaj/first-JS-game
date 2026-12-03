import { DUNGEON } from '../config/dungeon';
import { HAZARD_PATCHES } from '../config/hazards';
import { TILE_SIZE } from '../config/game';
import { getLevel } from '../config/levels';
import type { LevelHazard, LevelNumber } from '../config/levels';
import { SeededRng } from '../rng/SeededRng';
import { dungeonFromTiled } from './TiledMap';
import type { TiledMap } from './TiledMap';
import type { Direction, Dungeon, RoomData, RoomType } from './Dungeon';
import { TileType, createTileGrid, fillTiles, getTile, setTile } from './TileGrid';

interface Cell {
  gx: number;
  gy: number;
}

const DIRS: readonly { dir: Direction; dx: number; dy: number; opposite: Direction }[] = [
  { dir: 'n', dx: 0, dy: -1, opposite: 's' },
  { dir: 's', dx: 0, dy: 1, opposite: 'n' },
  { dir: 'e', dx: 1, dy: 0, opposite: 'w' },
  { dir: 'w', dx: -1, dy: 0, opposite: 'e' },
];

/**
 * Seeded level generator: a tree of rooms on a layout grid, joined by straight corridors.
 * Same (seed, level) → identical Dungeon on every machine (client and Phase 2 server).
 *
 * Rooms: 1 start + N combat + chest room(s) + exit portal room (or the boss room on boss levels).
 * A boss level may have no combat rooms at all (level 3: start room + boss arena).
 * The exit/boss room is the dead end farthest from the start.
 */
export class DungeonGenerator {
  /**
   * `map`: a hand-drawn Tiled map for this level (docs/MAP_EDITING.md); when it is not usable the
   * level is generated as usual (the error is reported through `onMapError`).
   */
  generate(seed: string, level: LevelNumber, map?: TiledMap, onMapError?: (e: Error) => void): Dungeon {
    if (map) {
      try {
        return dungeonFromTiled(map, seed, level);
      } catch (e) {
        onMapError?.(e instanceof Error ? e : new Error(String(e)));
      }
    }
    const cfg = getLevel(level);
    if (cfg.biome === 'pyramid') return this.generateClimb(seed, level);
    const maze = cfg.mazeRooms > 0;
    // maze: start + arena + maze rooms + final room
    const roomCount = maze ? 3 + cfg.mazeRooms : 1 + cfg.combatRooms + cfg.chestRooms + 1;
    const rng = new SeededRng(`${seed}#L${level}`);
    const size = Math.ceil(Math.sqrt(roomCount)) + DUNGEON.layoutPadding;

    for (let attempt = 0; attempt < DUNGEON.maxAttempts; attempt++) {
      const layout = this.growLayout(rng, size, roomCount, maze ? 1 : 4);
      if (maze) {
        const mazeTypes = this.assignMazeTypes(layout);
        if (!mazeTypes) continue;
        return this.build(rng, seed, level, layout, mazeTypes, 0, 0, cfg.hazard);
      }
      const types = this.assignTypes(rng, layout, cfg.chestRooms, cfg.end === 'boss' ? 'boss' : 'exit', Math.min(DUNGEON.minEndDepth, roomCount - 1));
      if (!types) continue;
      return this.build(rng, seed, level, layout, types, cfg.wavesMin, cfg.wavesMax, cfg.hazard);
    }
    throw new Error(`DungeonGenerator: no valid layout for seed "${seed}" level ${level}`);
  }

  /**
   * Pyramid: a chain of rooms climbing UP (start at the bottom → one mini-boss room each → exit
   * portal or the throne room at the top). Vertical corridors are stairs. Each step goes up, or
   * sideways (always the same side, then up again) so the chain never runs into itself.
   */
  private generateClimb(seed: string, level: LevelNumber): Dungeon {
    const cfg = getLevel(level);
    const rng = new SeededRng(`${seed}#L${level}`);
    const types: RoomType[] = ['start', ...cfg.miniBosses.map((): RoomType => 'mini'), cfg.end === 'boss' ? 'boss' : 'exit'];
    const n = types.length;
    const side = rng.chance(0.5) ? 1 : -1;
    const cells: Cell[] = [{ gx: 0, gy: 0 }];
    let sideways = false;
    for (let i = 1; i < n; i++) {
      const prev = cells[i - 1] as Cell;
      sideways = !sideways && i < n - 1 && rng.chance(0.45);
      cells.push(sideways ? { gx: prev.gx + side, gy: prev.gy } : { gx: prev.gx, gy: prev.gy - 1 });
    }
    const edges: [number, number][] = cells.slice(1).map((_, i) => [i, i + 1]);
    const d = this.build(rng, seed, level, { cells, edges }, types, 0, 0, 'none');
    let mini = 0;
    d.rooms.forEach((r, i) => {
      r.climb = i;
      if (r.type === 'mini') r.miniBoss = cfg.miniBosses[mini++];
    });
    return d;
  }

  /** Random tree growth from the centre cell. Returns cells and parent links (tree edges). */
  private growLayout(rng: SeededRng, size: number, count: number, startDegreeMax: number): { cells: Cell[]; edges: [number, number][] } {
    const start = Math.floor(size / 2);
    const cells: Cell[] = [{ gx: start, gy: start }];
    const edges: [number, number][] = [];
    const taken = new Set<string>([`${start},${start}`]);
    let guard = 0;
    while (cells.length < count && guard++ < 10_000) {
      // prefer growing from rooms with few neighbours: longer, branchier layouts
      const from = rng.int(0, cells.length - 1);
      const base = cells[from];
      if (!base) continue;
      const degree = edges.filter(([a, b]) => a === from || b === from).length;
      if (from === 0 && degree >= startDegreeMax) continue;
      if (degree >= 3 && rng.chance(0.8)) continue;
      const d = rng.pick(DIRS);
      const gx = base.gx + d.dx;
      const gy = base.gy + d.dy;
      if (gx < 0 || gy < 0 || gx >= size || gy >= size || taken.has(`${gx},${gy}`)) continue;
      taken.add(`${gx},${gy}`);
      cells.push({ gx, gy });
      edges.push([from, cells.length - 1]);
    }
    return { cells, edges };
  }

  /**
   * Maze level: start = cell 0, the guardian arena ('boss') = its only neighbour, the final room =
   * the dead end farthest from the arena, every other room a small 'maze' room.
   */
  private assignMazeTypes(layout: { cells: Cell[]; edges: [number, number][] }): RoomType[] | null {
    const n = layout.cells.length;
    const depth = this.depths(n, layout.edges);
    let final = -1;
    for (let i = 2; i < n; i++) if (final < 0 || (depth[i] ?? 0) > (depth[final] ?? 0)) final = i;
    if (final < 0 || (depth[final] ?? 0) - 1 < DUNGEON.mazeMinDepth) return null;
    const types = new Array<RoomType>(n).fill('maze');
    types[0] = 'start';
    types[1] = 'boss';
    types[final] = 'final';
    return types;
  }

  /** Rooms' distance (in rooms) from the start room. */
  private depths(n: number, edges: readonly [number, number][]): number[] {
    const adj: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
      adj[a]?.push(b);
      adj[b]?.push(a);
    }
    const depth = new Array<number>(n).fill(-1);
    depth[0] = 0;
    const queue = [0];
    while (queue.length) {
      const i = queue.shift() as number;
      for (const j of adj[i] ?? []) {
        if (depth[j] === -1) {
          depth[j] = (depth[i] ?? 0) + 1;
          queue.push(j);
        }
      }
    }
    return depth;
  }

  /** start = cell 0; end room = farthest dead end; chests on other dead ends where possible. */
  private assignTypes(
    rng: SeededRng,
    layout: { cells: Cell[]; edges: [number, number][] },
    chestCount: number,
    endType: RoomType,
    minEndDepth: number,
  ): RoomType[] | null {
    const n = layout.cells.length;
    const adj: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of layout.edges) {
      adj[a]?.push(b);
      adj[b]?.push(a);
    }
    const depth = new Array<number>(n).fill(-1);
    depth[0] = 0;
    const queue = [0];
    while (queue.length) {
      const i = queue.shift() as number;
      for (const j of adj[i] ?? []) {
        if (depth[j] === -1) {
          depth[j] = (depth[i] ?? 0) + 1;
          queue.push(j);
        }
      }
    }
    const leaves = [...Array(n).keys()].filter((i) => i !== 0 && (adj[i]?.length ?? 0) === 1);
    const maxDepth = Math.max(...leaves.map((i) => depth[i] ?? 0));
    if (maxDepth < minEndDepth) return null;
    const end = rng.pick(leaves.filter((i) => depth[i] === maxDepth));

    const types = new Array<RoomType>(n).fill('combat');
    types[0] = 'start';
    types[end] = endType;
    // chests: other dead ends first, never right next to the start if avoidable
    const chestCandidates = rng.shuffle(leaves.filter((i) => i !== end));
    const fallback = rng.shuffle([...Array(n).keys()].filter((i) => i !== 0 && i !== end && !leaves.includes(i)));
    const chests = [...chestCandidates, ...fallback].slice(0, chestCount);
    if (chests.length < chestCount) return null;
    for (const c of chests) types[c] = 'chest';
    return types;
  }

  private build(
    rng: SeededRng,
    seed: string,
    level: LevelNumber,
    layout: { cells: Cell[]; edges: [number, number][] },
    types: RoomType[],
    wavesMin: number,
    wavesMax: number,
    hazard: LevelHazard,
  ): Dungeon {
    // trim the layout to the used cells
    const minGx = Math.min(...layout.cells.map((c) => c.gx));
    const minGy = Math.min(...layout.cells.map((c) => c.gy));
    const layoutW = Math.max(...layout.cells.map((c) => c.gx)) - minGx + 1;
    const layoutH = Math.max(...layout.cells.map((c) => c.gy)) - minGy + 1;
    const cellT = DUNGEON.cellTiles;
    const grid = createTileGrid(layoutW * cellT, layoutH * cellT, TILE_SIZE, TileType.Wall);

    const rooms: RoomData[] = layout.cells.map((c, i) => {
      const type = types[i] ?? 'combat';
      const range = DUNGEON.roomSize[type];
      const w = rng.int(range.w[0], range.w[1]);
      const h = rng.int(range.h[0], range.h[1]);
      const gx = c.gx - minGx;
      const gy = c.gy - minGy;
      const x0 = gx * cellT + Math.floor((cellT - w) / 2);
      const y0 = gy * cellT + Math.floor((cellT - h) / 2);
      return {
        id: `room_${i}`,
        type,
        gx,
        gy,
        x0,
        y0,
        x1: x0 + w - 1,
        y1: y0 + h - 1,
        doors: [],
        waves: type === 'combat' ? rng.int(wavesMin, wavesMax) : 0,
      };
    });

    for (const r of rooms) fillTiles(grid, r.x0, r.y0, r.x1 - r.x0 + 1, r.y1 - r.y0 + 1, TileType.Floor);
    for (const [a, b] of layout.edges) {
      const ra = rooms[a];
      const rb = rooms[b];
      if (ra && rb) this.connect(grid, ra, rb, getLevel(level).biome === 'pyramid');
    }
    for (const r of rooms) if (r.type === 'combat' || r.type === 'mini') this.addPillars(rng, grid, r);
    if (hazard !== 'none') for (const r of rooms) if (r.type === 'combat' || r.type === 'maze') this.addHazards(rng, grid, r, hazard);

    const start = rooms[0];
    return { seed, level, grid, rooms, startRoomId: start?.id ?? 'room_0', layoutW, layoutH };
  }

  /** Carves a straight corridor between two adjacent rooms and records the doors on both. */
  private connect(grid: Dungeon['grid'], a: RoomData, b: RoomData, stairs = false): void {
    const half = Math.floor(DUNGEON.corridorWidth / 2);
    const cellT = DUNGEON.cellTiles;
    const dir = DIRS.find((d) => d.dx === b.gx - a.gx && d.dy === b.gy - a.gy);
    if (!dir) return;
    if (dir.dx !== 0) {
      const [left, right] = dir.dx > 0 ? [a, b] : [b, a];
      const cy = left.gy * cellT + Math.floor(cellT / 2);
      fillTiles(grid, left.x1 + 1, cy - half, right.x0 - left.x1 - 1, DUNGEON.corridorWidth, TileType.Floor);
      const rows = range(cy - half, cy + half);
      left.doors.push({ dir: 'e', toRoomId: right.id, tiles: rows.map((r) => [left.x1 + 1, r] as const) });
      right.doors.push({ dir: 'w', toRoomId: left.id, tiles: rows.map((r) => [right.x0 - 1, r] as const) });
    } else {
      const [top, bottom] = dir.dy > 0 ? [a, b] : [b, a];
      const cx = top.gx * cellT + Math.floor(cellT / 2);
      fillTiles(grid, cx - half, top.y1 + 1, DUNGEON.corridorWidth, bottom.y0 - top.y1 - 1, stairs ? TileType.Stairs : TileType.Floor);
      const cols = range(cx - half, cx + half);
      top.doors.push({ dir: 's', toRoomId: bottom.id, tiles: cols.map((c) => [c, top.y1 + 1] as const) });
      bottom.doors.push({ dir: 'n', toRoomId: top.id, tiles: cols.map((c) => [c, bottom.y0 - 1] as const) });
    }
  }

  /** A few 2×2 pillars for cover, never on the doorway lanes or touching each other. */
  private addPillars(rng: SeededRng, grid: Dungeon['grid'], r: RoomData): void {
    const m = DUNGEON.pillarMarginTiles;
    const count = rng.int(0, DUNGEON.maxPillars);
    const cx = Math.floor((r.x0 + r.x1) / 2);
    const cy = Math.floor((r.y0 + r.y1) / 2);
    for (let i = 0, tries = 0; i < count && tries < 30; tries++) {
      const x = rng.int(r.x0 + m, r.x1 - m - 1);
      const y = rng.int(r.y0 + m, r.y1 - m - 1);
      // keep the centre cross (door lanes) free
      if (Math.abs(x - cx) <= 2 || Math.abs(x + 1 - cx) <= 2 || Math.abs(y - cy) <= 2 || Math.abs(y + 1 - cy) <= 2) continue;
      let free = true;
      for (let yy = y - 1; yy <= y + 2 && free; yy++) {
        for (let xx = x - 1; xx <= x + 2 && free; xx++) if (getTile(grid, xx, yy) !== TileType.Floor) free = false;
      }
      if (!free) continue;
      for (let yy = y; yy <= y + 1; yy++) for (let xx = x; xx <= x + 1; xx++) setTile(grid, xx, yy, TileType.Wall);
      i++;
    }
  }

  /** Ice or lava patches on plain floor; lava keeps the doorway lanes free so every path stays safe. */
  private addHazards(rng: SeededRng, grid: Dungeon['grid'], r: RoomData, hazard: Exclude<LevelHazard, 'none'>): void {
    const rule = HAZARD_PATCHES[hazard];
    const tile = hazard === 'ice' ? TileType.Ice : TileType.Lava;
    const cx = Math.floor((r.x0 + r.x1) / 2);
    const cy = Math.floor((r.y0 + r.y1) / 2);
    const lane = rule.keepLanesClear;
    const count = rng.int(rule.count[0], rule.count[1]);
    for (let i = 0; i < count; i++) {
      const w = rng.int(rule.size[0], rule.size[1]);
      const h = rng.int(rule.size[0], rule.size[1]);
      const x = rng.int(r.x0 + 1, Math.max(r.x0 + 1, r.x1 - w));
      const y = rng.int(r.y0 + 1, Math.max(r.y0 + 1, r.y1 - h));
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) {
          if (lane > 0 && (Math.abs(xx - cx) <= lane || Math.abs(yy - cy) <= lane)) continue;
          if (getTile(grid, xx, yy) === TileType.Floor) setTile(grid, xx, yy, tile);
        }
      }
    }
  }
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
}

