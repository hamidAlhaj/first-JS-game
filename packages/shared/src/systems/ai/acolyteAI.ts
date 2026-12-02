import { ACOLYTE } from '../../config/acolyte';
import { DEG_TO_RAD, distSq } from '../../util/math';
import { pointInRoom } from '../../world/Dungeon';
import type { World } from '../../world/World';
import type { BossRuntime, EnemyState } from '../../types/EnemyState';
import { spawnBullet } from '../spawnBullet';
import { keepDistance, moveAt, setAction, stop } from './common';
import type { AIContext } from './common';

/**
 * Frost Acolyte (level 6 boss, weak human mage). Stage machine — see config/acolyte.ts:
 * 0 shielded → 1 pistol → (75%) 2 flee through the maze → 3 wait in the final room →
 * (RoomController: a player walks in, doors lock) 4 pistol → (25%) 5 flee in the room →
 * (caught or 1 HP) 6 stands still → dies (the client shows his last words).
 */
export function acolyteBehaviour(ctx: AIContext): void {
  const e = ctx.enemy;
  const b = e.boss;
  if (!b) return;
  const { world } = ctx;
  b.timer += ctx.dt;

  switch (b.stage) {
    case 0:
      stop(e);
      setAction(e, 'idle');
      e.shielded = guardiansAlive(world);
      if (!e.shielded) {
        b.stage = 1;
        e.attackTimer = 0.8;
      }
      return;
    case 1:
    case 4: {
      const fleeAt = b.stage === 1 ? ACOLYTE.fleeAt[0] : ACOLYTE.fleeAt[1];
      if (e.hp <= e.maxHp * fleeAt) {
        endShooting(e, b);
        if (b.stage === 1) startMazeFlee(world, e, b);
        else b.stage = 5;
        world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'flee', stage: 'release', x: e.x, y: e.y });
        return;
      }
      fight(ctx, b);
      return;
    }
    case 2:
      followPath(e, b);
      return;
    case 3:
      stop(e);
      setAction(e, 'idle');
      e.aimAngle = ctx.angle;
      return;
    case 5: {
      // runs away inside the final room until a player catches him (or he is down to 1 HP)
      setAction(e, 'move');
      moveAt(e, ctx.angle + Math.PI, ACOLYTE.runSpeed);
      const caught = ctx.dist <= ACOLYTE.catchDistance + e.radius || e.hp <= 1;
      if (caught) {
        stop(e);
        b.stage = 6;
        setAction(e, 'idle', ACOLYTE.caughtTime);
        world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'caught', stage: 'release', x: e.x, y: e.y });
      }
      return;
    }
    default:
      // caught: stands still, then falls
      stop(e);
      if (e.actionTimer > 0) return;
      e.hp = 0;
      e.state = 'dead';
      world.events.push({ type: 'enemyKilled', targetId: e.id, typeId: e.typeId, elite: false, x: e.x, y: e.y });
  }
}

function guardiansAlive(world: World): boolean {
  for (const other of world.enemies.values()) {
    if (other.state !== 'dead' && (ACOLYTE.guardians as readonly string[]).includes(other.typeId)) return true;
  }
  return false;
}

/** Keeps his distance and shoots his pistol in bursts: aim telegraph (muzzle glow) → shots → rest. */
function fight(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const g = ACOLYTE.pistol;
  e.aimAngle = ctx.angle;
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    setAction(e, 'attack');
    b.step = 0;
    b.timer = 0;
    return;
  }
  if (e.action === 'attack') {
    stop(e);
    while (b.step < g.shots && b.timer >= b.step * g.shotInterval) {
      const spread = ctx.world.rng.range(-g.spreadDeg, g.spreadDeg) * DEG_TO_RAD;
      spawnBullet(ctx.world, {
        team: 'enemy',
        kind: 'enemy',
        ownerId: e.id,
        x: e.x + Math.cos(ctx.angle) * 6,
        y: e.y + Math.sin(ctx.angle) * 6,
        angle: ctx.angle + spread,
        speed: g.speed,
        damage: g.damage,
        radius: g.radius,
        lifetime: 4,
      });
      ctx.world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'pistol', x: e.x, y: e.y });
      b.step++;
    }
    if (b.step >= g.shots) endShooting(e, b);
    return;
  }
  setAction(e, 'move');
  keepDistance(ctx, ACOLYTE.keepDistance, 15, ACOLYTE.strafeSpeed);
  if (e.attackTimer <= 0 && ctx.canSee) {
    stop(e);
    setAction(e, 'windup', g.telegraph);
  }
}

function endShooting(e: EnemyState, b: BossRuntime): void {
  setAction(e, 'move');
  b.step = 0;
  e.attackTimer = ACOLYTE.pistol.rest;
}

/** Route from the room he is in to the final room: door → door → ... → final room centre. */
function startMazeFlee(world: World, e: EnemyState, b: BossRuntime): void {
  b.stage = 2;
  b.path = [];
  b.step = 0;
  const d = world.dungeon;
  if (!d) return;
  const ts = d.grid.tileSize;
  const here = d.rooms.find((r) => pointInRoom(r, ts, e.x, e.y));
  const final = d.rooms.find((r) => r.type === 'final');
  if (!here || !final) return;
  // breadth-first search over the room graph
  const prev = new Map<string, string>([[here.id, '']]);
  const queue = [here.id];
  while (queue.length) {
    const id = queue.shift() as string;
    if (id === final.id) break;
    for (const door of d.rooms.find((r) => r.id === id)?.doors ?? []) {
      if (prev.has(door.toRoomId)) continue;
      prev.set(door.toRoomId, id);
      queue.push(door.toRoomId);
    }
  }
  const chain: string[] = [];
  for (let id = final.id; id; id = prev.get(id) ?? '') chain.unshift(id);
  const doorMid = (fromId: string, toId: string): [number, number] | null => {
    const door = d.rooms.find((r) => r.id === fromId)?.doors.find((dd) => dd.toRoomId === toId);
    const t = door?.tiles[Math.floor((door?.tiles.length ?? 1) / 2)];
    return t ? [(t[0] + 0.5) * ts, (t[1] + 0.5) * ts] : null;
  };
  for (let i = 0; i + 1 < chain.length; i++) {
    const a = chain[i] as string;
    const c = chain[i + 1] as string;
    const out = doorMid(a, c);
    const inn = doorMid(c, a);
    if (out) b.path.push(...out);
    if (inn) b.path.push(...inn);
  }
  b.path.push((final.x0 + final.x1 + 1) * ts * 0.5, (final.y0 + final.y1 + 1) * ts * 0.5);
}

function followPath(e: EnemyState, b: BossRuntime): void {
  setAction(e, 'move');
  const x = b.path[b.step * 2];
  const y = b.path[b.step * 2 + 1];
  if (x === undefined || y === undefined) {
    stop(e);
    b.stage = 3;
    return;
  }
  if (distSq(e.x, e.y, x, y) <= 9) {
    b.step++;
    return;
  }
  moveAt(e, Math.atan2(y - e.y, x - e.x), ACOLYTE.runSpeed);
}
