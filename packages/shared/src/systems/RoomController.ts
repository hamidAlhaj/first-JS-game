import { CHEST_CONTENTS, MINI_BOSS_REWARD, ROOMS, ROOM_CLEAR_REWARD } from '../config/dungeon';
import { MINI_INTRO } from '../config/pyramid';
import { AMISTAB } from '../config/amistab';
import { ACOLYTE } from '../config/acolyte';
import { BOSS } from '../config/boss';
import { ENEMY_ROSTER, getEnemy } from '../config/enemies';
import { LOOT } from '../config/loot';
import { getLevel } from '../config/levels';
import type { LevelNumber } from '../config/levels';
import { boxHitsWall } from '../movement/collideBox';
import type { EnemyState } from '../types/EnemyState';
import type { RoomState } from '../types/RoomState';
import { distSq } from '../util/math';
import { pointInRoom, roomCenterPx } from '../world/Dungeon';
import type { RoomData } from '../world/Dungeon';
import { TileType, setTile } from '../world/TileGrid';
import type { World } from '../world/World';
import { damageEnemy } from './DamageRules';
import { dropLoot, spawnPickup } from './drops';
import { rollElite, spawnEnemy } from './spawnEnemy';

/**
 * Soul-Knight-style room flow on a generated dungeon:
 *  - entering a room marks it visited (minimap);
 *  - stepping fully into an un-cleared combat room closes its doors (Barrier tiles) and
 *    starts its waves; each wave spawns when the previous one is dead;
 *  - after the last wave the doors open and a small reward drops;
 *  - touching the chest opens it; stepping into the portal ends the level.
 */
export class RoomController {
  update(world: World, dt: number): void {
    const dungeon = world.dungeon;
    if (!dungeon) return;
    const ts = dungeon.grid.tileSize;

    for (const p of world.players.values()) {
      if (p.state !== 'alive') continue;
      for (const room of dungeon.rooms) {
        const st = world.rooms.get(room.id);
        if (!st) continue;
        if (pointInRoom(room, ts, p.x, p.y)) {
          if (!st.visited) {
            st.visited = true;
            world.events.push({ type: 'roomEntered', roomId: room.id, roomType: room.type, firstVisit: true, playerId: p.id });
          }
          if (st.phase === 'idle' && pointInRoom(room, ts, p.x, p.y, ROOMS.lockInset)) {
            // the final room (level 6) only locks once the fleeing Frost Acolyte waits in it
            if (room.type !== 'final' || this.waitingBoss(world)) this.lock(world, room, st);
          }
        }
      }
    }

    for (const room of dungeon.rooms) {
      const st = world.rooms.get(room.id);
      if (st?.phase !== 'active') continue;
      if (room.type === 'boss' || room.type === 'mini') this.runBoss(world, room, st);
      else if (room.type !== 'final') this.runWaves(world, room, st, dt);
    }

    this.updateChests(world);
    this.updatePortal(world);
  }

  /** The room the point is in (floor area), or null in corridors. */
  roomAt(world: World, x: number, y: number): RoomData | null {
    const d = world.dungeon;
    if (!d) return null;
    return d.rooms.find((r) => pointInRoom(r, d.grid.tileSize, x, y)) ?? null;
  }

  private lock(world: World, room: RoomData, st: RoomState): void {
    st.phase = 'active';
    st.wave = 0;
    st.waveTimer = ROOMS.firstWaveDelay;
    st.enemyIds = [];
    setDoors(world, room, TileType.Barrier);
    world.events.push({ type: 'roomLocked', roomId: room.id });
    if (room.type === 'boss' || room.type === 'mini') this.spawnBoss(world, room, st);
    if (room.type === 'final') {
      const boss = this.waitingBoss(world);
      if (boss?.boss) boss.boss.stage = 4; // he fights again
    }
  }

  /** Boss room: the level's boss appears in the centre, frozen for the intro (name banner + camera pan). */
  private spawnBoss(world: World, room: RoomData, st: RoomState): void {
    const c = roomCenterPx(room, world.grid.tileSize);
    // pyramid: the room's own mini-boss, alone
    const typeId = room.type === 'mini' ? (room.miniBoss ?? '') : (getLevel(world.level).boss ?? BOSS.id);
    const boss = spawnEnemy(world, typeId, c.x, c.y - world.grid.tileSize * 2);
    if (!boss) return;
    boss.spawnTimer = room.type === 'mini' ? MINI_INTRO : typeId.startsWith('amistab') ? AMISTAB.intro : BOSS.introTime;
    boss.attackTimer = 0.6;
    st.bossId = boss.id;
    if (boss.typeId === ACOLYTE.id) {
      // his three guardians stand between him and the door; he hides behind a frost shield
      boss.shielded = true;
      ACOLYTE.guardians.forEach((id, i) => {
        const a = Math.PI / 2 + (i - 1) * 0.9;
        spawnEnemy(world, id, boss.x + Math.cos(a) * ACOLYTE.guardianDistance, boss.y + Math.sin(a) * ACOLYTE.guardianDistance);
      });
    }
    st.bossX = boss.x;
    st.bossY = boss.y;
    world.events.push({ type: 'bossIntro', enemyId: boss.id, x: boss.x, y: boss.y });
  }

  private runBoss(world: World, room: RoomData, st: RoomState): void {
    const boss = st.bossId ? world.enemies.get(st.bossId) : undefined;
    if (boss && boss.state !== 'dead') {
      st.bossX = boss.x;
      st.bossY = boss.y;
      // the Frost Acolyte flees into the maze: open the arena (once)
      if (boss.typeId === ACOLYTE.id && (boss.boss?.stage ?? 0) >= 2 && st.wave === 0) {
        st.wave = 1;
        setDoors(world, room, TileType.Floor);
        world.events.push({ type: 'roomCleared', roomId: room.id, x: boss.x, y: boss.y });
      }
      return;
    }
    // Gravemaw is down: its minions fall with it, then doors open, coins rain and the portal appears.
    for (const e of world.enemies.values()) if (e.state === 'alive') damageEnemy(world, e, e.hp, 0, 0);
    for (const e of world.enemies.values()) if (e.state === 'spawning') e.state = 'dead';
    if (room.type === 'mini') {
      // a pyramid mini-boss fell: its helpers with it, a reward (potion included), the doors open
      st.phase = 'cleared';
      setDoors(world, room, TileType.Floor);
      dropLoot(world, st.bossX, st.bossY, MINI_BOSS_REWARD);
      world.events.push({ type: 'roomCleared', roomId: room.id, x: st.bossX, y: st.bossY });
      st.bossId = null;
      return;
    }
    st.phase = 'cleared';
    setDoors(world, room, TileType.Floor);
    // any other room still locked by the fight (level 6 final room) opens too
    for (const other of world.dungeon?.rooms ?? []) {
      const ost = world.rooms.get(other.id);
      if (ost?.phase === 'active' && other.type === 'final') {
        ost.phase = 'cleared';
        setDoors(world, other, TileType.Floor);
      }
    }
    const rain = BOSS.coinRain;
    for (let i = 0; i < rain.coins; i++) scatterFaster(spawnPickup(world, 'coin', LOOT.coinValue, st.bossX, st.bossY), rain.scatterMultiplier);
    for (let i = 0; i < rain.ammo; i++) scatterFaster(spawnPickup(world, 'ammo', LOOT.ammoBoxValue, st.bossX, st.bossY), rain.scatterMultiplier);
    // the portal opens in the room where the boss fell (level 6: the final room)
    const endRoom = this.roomAt(world, st.bossX, st.bossY) ?? room;
    const c = roomCenterPx(endRoom, world.grid.tileSize);
    world.portal = { roomId: endRoom.id, x: c.x, y: c.y + world.grid.tileSize * 3, used: false };
    world.events.push({ type: 'bossDefeated', enemyId: st.bossId ?? '', x: st.bossX, y: st.bossY });
    world.events.push({ type: 'roomCleared', roomId: room.id, x: c.x, y: c.y });
    st.bossId = null;
  }

  /** The Frost Acolyte when he is waiting in the final room (stage 3). */
  private waitingBoss(world: World): EnemyState | undefined {
    for (const e of world.enemies.values()) if (e.state === 'alive' && e.boss?.stage === 3) return e;
    return undefined;
  }

  private runWaves(world: World, room: RoomData, st: RoomState, dt: number): void {
    // Everything inside the closed room counts (wave enemies, split mini slimes, debug spawns).
    const ts = world.grid.tileSize;
    st.enemyIds = [];
    for (const e of world.enemies.values()) if (!e.hidden && pointInRoom(room, ts, e.x, e.y, -ts)) st.enemyIds.push(e.id);
    if (st.enemyIds.length > 0) return;

    if (st.wave >= room.waves) {
      this.clear(world, room, st);
      return;
    }
    st.waveTimer -= dt;
    if (st.waveTimer > 0) return;
    st.wave++;
    this.spawnWave(world, room, st);
    st.waveTimer = ROOMS.waveDelay;
    world.events.push({ type: 'waveStarted', roomId: room.id, wave: st.wave, waves: room.waves });
  }

  private spawnWave(world: World, room: RoomData, st: RoomState): void {
    const cfg = getLevel(world.level);
    const level = cfg.number as LevelNumber;
    const count = world.rng.int(cfg.enemiesPerWaveMin, cfg.enemiesPerWaveMax);
    const inWave = new Map<string, number>();
    const ts = world.grid.tileSize;

    const entries = roomEntries(world, room, ts);
    for (let i = 0; i < count; i++) {
      const typeId = pickEnemyType(world, level, inWave);
      if (!typeId) break;
      const config = getEnemy(typeId);
      const radius = config?.radius ?? 6;
      // monsters walk in from a door / opening at the room edge; rooted ones and mines still rise from the floor
      const walks = !config?.rooted && config?.ai.behaviour !== 'mine' && entries.length > 0;
      const entry = walks ? world.rng.pick(entries) : null;
      const jitter = world.rng.range(-ts, ts);
      const spot = entry ? { x: entry.x + (entry.dy !== 0 ? jitter : 0), y: entry.y + (entry.dx !== 0 ? jitter : 0) } : findSpawnSpot(world, room, ts, radius);
      if (!spot) continue;
      const e = spawnEnemy(world, typeId, spot.x, spot.y, {
        hpMultiplier: cfg.enemyHpMultiplier,
        elite: rollElite(world),
      });
      if (!e) continue;
      if (entry) {
        e.entering = true;
        e.entryX = spot.x;
        e.entryY = spot.y;
        e.spawnTimer = ROOMS.enterTime;
        e.moveX = (entry.dx * ROOMS.enterDepth) / ROOMS.enterTime;
        e.moveY = (entry.dy * ROOMS.enterDepth) / ROOMS.enterTime;
        e.facing = entry.dx < 0 ? -1 : 1;
      }
      st.enemyIds.push(e.id);
      inWave.set(typeId, (inWave.get(typeId) ?? 0) + 1);
    }
  }

  private clear(world: World, room: RoomData, st: RoomState): void {
    st.phase = 'cleared';
    setDoors(world, room, TileType.Floor);
    const c = roomCenterPx(room, world.grid.tileSize);
    dropLoot(world, c.x, c.y, ROOM_CLEAR_REWARD);
    world.events.push({ type: 'roomCleared', roomId: room.id, x: c.x, y: c.y });
  }

  private updateChests(world: World): void {
    const r2 = ROOMS.chestOpenRadius * ROOMS.chestOpenRadius;
    for (const chest of world.chests) {
      if (chest.opened) continue;
      for (const p of world.players.values()) {
        if (p.state !== 'alive' || distSq(p.x, p.y, chest.x, chest.y) > r2) continue;
        chest.opened = true;
        const pick = weightedPick(world, CHEST_CONTENTS);
        chest.content = pick.content;
        for (let i = 0; i < pick.count; i++) {
          if (pick.content === 'potion') spawnPickup(world, 'potion', LOOT.potionHeal, chest.x, chest.y + 6);
          else if (pick.content === 'coins') spawnPickup(world, 'coin', LOOT.coinValue, chest.x, chest.y + 6);
          else if (pick.content === 'armor') spawnPickup(world, 'armor', LOOT.armorValue, chest.x, chest.y + 6);
          else spawnPickup(world, 'ammo', LOOT.ammoBoxValue, chest.x, chest.y + 6);
        }
        world.events.push({ type: 'chestOpened', chestId: chest.id, content: pick.content, x: chest.x, y: chest.y });
        break;
      }
    }
  }

  private updatePortal(world: World): void {
    const portal = world.portal;
    if (!portal || portal.used) return;
    const r2 = ROOMS.portalRadius * ROOMS.portalRadius;
    for (const p of world.players.values()) {
      if (p.state !== 'alive' || distSq(p.x, p.y, portal.x, portal.y) > r2) continue;
      portal.used = true;
      world.events.push({ type: 'portalEntered', playerId: p.id });
      return;
    }
  }
}

function scatterFaster(p: { vx: number; vy: number }, k: number): void {
  p.vx *= k;
  p.vy *= k;
}

function setDoors(world: World, room: RoomData, type: TileType): void {
  for (const door of room.doors) for (const [c, r] of door.tiles) setTile(world.grid, c, r, type);
}

/** Weighted pick among enemies allowed on this level, honouring `maxPerWave`. */
function pickEnemyType(world: World, level: LevelNumber, inWave: Map<string, number>): string | null {
  const options: { id: string; weight: number }[] = [];
  for (const id of ENEMY_ROSTER) {
    const rule = getEnemy(id)?.spawn[level];
    if (!rule) continue;
    if (rule.maxPerWave !== undefined && (inWave.get(id) ?? 0) >= rule.maxPerWave) continue;
    options.push({ id, weight: rule.weight });
  }
  if (options.length === 0) return null;
  return weightedPick(world, options).id;
}

function weightedPick<T extends { weight: number }>(world: World, items: readonly T[]): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let roll = world.rng.range(0, total);
  for (const item of items) {
    roll -= item.weight;
    if (roll < 0) return item;
  }
  return items[items.length - 1] as T;
}

/**
 * Where wave monsters come in: just inside every door of the room and the middle of each wall (dark
 * openings), with the inward direction. Openings near a player are left out (fairness: nothing
 * appears next to a player).
 */
function roomEntries(world: World, room: RoomData, ts: number): { x: number; y: number; dx: number; dy: number }[] {
  const inset = ts * 0.9;
  const cx = ((room.x0 + room.x1 + 1) / 2) * ts;
  const cy = ((room.y0 + room.y1 + 1) / 2) * ts;
  const top = room.y0 * ts + inset;
  const bottom = (room.y1 + 1) * ts - inset;
  const left = room.x0 * ts + inset;
  const right = (room.x1 + 1) * ts - inset;
  const list = [
    { x: cx, y: top, dx: 0, dy: 1 },
    { x: cx, y: bottom, dx: 0, dy: -1 },
    { x: left, y: cy, dx: 1, dy: 0 },
    { x: right, y: cy, dx: -1, dy: 0 },
  ];
  for (const door of room.doors) {
    const mid = door.tiles[Math.floor(door.tiles.length / 2)];
    if (!mid) continue;
    const x = (mid[0] + 0.5) * ts;
    const y = (mid[1] + 0.5) * ts;
    if (door.dir === 'n') list.push({ x, y: top, dx: 0, dy: 1 });
    else if (door.dir === 's') list.push({ x, y: bottom, dx: 0, dy: -1 });
    else if (door.dir === 'w') list.push({ x: left, y, dx: 1, dy: 0 });
    else list.push({ x: right, y, dx: -1, dy: 0 });
  }
  // a hand-drawn map's spawn points replace the automatic openings
  if (room.spawns?.length) {
    list.length = 0;
    for (const [c, r] of room.spawns) {
      const x = (c + 0.5) * ts;
      const y = (r + 0.5) * ts;
      const horizontal = Math.abs(cx - x) / (room.x1 - room.x0 + 1) > Math.abs(cy - y) / (room.y1 - room.y0 + 1);
      list.push({ x, y, dx: horizontal ? Math.sign(cx - x) : 0, dy: horizontal ? 0 : Math.sign(cy - y) || 1 });
    }
  }
  const min2 = ROOMS.minSpawnDistance * ROOMS.minSpawnDistance;
  return list.filter((p) => !boxHitsWall(world.grid, p.x, p.y, 4, 4) && [...world.players.values()].every((pl) => distSq(pl.x, pl.y, p.x, p.y) >= min2));
}

/** Random free floor spot in the room, away from walls, pillars and players. */
function findSpawnSpot(world: World, room: RoomData, ts: number, radius: number): { x: number; y: number } | null {
  const min2 = ROOMS.minSpawnDistance * ROOMS.minSpawnDistance;
  for (let i = 0; i < ROOMS.spawnAttempts; i++) {
    const x = world.rng.range((room.x0 + 1) * ts, room.x1 * ts);
    const y = world.rng.range((room.y0 + 1) * ts, room.y1 * ts);
    if (boxHitsWall(world.grid, x, y, radius + 2, radius + 2)) continue;
    let tooClose = false;
    for (const p of world.players.values()) if (distSq(x, y, p.x, p.y) < min2) tooClose = true;
    if (!tooClose) return { x, y };
  }
  return null;
}
