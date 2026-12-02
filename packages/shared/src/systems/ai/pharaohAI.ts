import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { PharaohMove, PharaohSpec } from '../../config/pyramid';
import { boxHitsWall } from '../../movement/collideBox';
import type { MarkState, MarkStyle } from '../../types/MarkState';
import type { BossRuntime, EnemyState } from '../../types/EnemyState';
import type { PlayerState } from '../../types/PlayerState';
import { DEG_TO_RAD, angleDiff, distSq, distSqToSegment, turnToward } from '../../util/math';
import { pointInRoom } from '../../world/Dungeon';
import type { RoomData } from '../../world/Dungeon';
import { rayToWall } from '../../world/lineOfSight';
import type { World } from '../../world/World';
import { damagePlayer } from '../DamageRules';
import { spawnEnemy } from '../spawnEnemy';
import { fireFan, keepDistance, moveAt, setAction, stop } from './common';
import type { AIContext } from './common';

/**
 * Runs one pyramid mini-boss (or one of Amistab's forms) from its move list (config/pyramid.ts):
 * rest (keeping its distance) → pick a RANDOM move (never the same twice in a row, seeded rng) →
 * telegraph (`tele`, action 'windup') → the move → rest. Passives: rage, heal, rewind, revive, invisible.
 * BossRuntime: `move` = move index, `attack` = its kind, `step`/`timer` = sub-stage clock,
 * `targetX/Y` = locked spot, `angle` = locked direction, `path` = move numbers, `hitWall` = hit landed,
 * `stage` = previous move index.
 */
export function pharaohBehaviour(ctx: AIContext, spec: PharaohSpec, onRelease?: (m: PharaohMove) => void): void {
  const e = ctx.enemy;
  const b = e.boss;
  if (!b) return;
  const { world, dt } = ctx;
  b.timer += dt;
  e.sinceHit += dt;
  if (!passives(ctx, spec, b)) return;
  const speedK = b.phase === 2 && spec.rage ? spec.rage.speed : 1;

  if (b.attack === null) {
    e.veiled = spec.invisible === true;
    setAction(e, 'move');
    keepDistance(ctx, spec.keep, 12, spec.speed * speedK);
    if (e.attackTimer <= 0) start(ctx, spec, b, pickMove(ctx, spec, b));
    return;
  }
  const m = spec.moves[b.move];
  if (!m) return end(ctx, spec, b);
  if (e.action === 'windup') {
    if (m.kind !== 'dive') stop(e);
    if (m.kind === 'gaze') gaze(world, e, m);
    if (e.actionTimer > 0) return;
    setAction(e, 'attack');
    b.timer = 0;
    b.step = 0;
    b.hitWall = false;
    world.events.push({ type: 'bossAttack', enemyId: e.id, attack: m.kind, stage: 'release', x: e.x, y: e.y });
    onRelease?.(m);
    release(ctx, spec, b, m);
    return;
  }
  run(ctx, spec, b, m, speedK);
}

/** Abort whatever the boss is doing (Amistab changing form, Osiris reviving). */
export function cancelMove(e: EnemyState): void {
  const b = e.boss;
  if (b) b.attack = null;
  e.reflecting = false;
  e.hidden = false;
  stop(e);
  setAction(e, 'move');
}

// ------------------------------------------------------------------ passives

/** Returns false when a passive took over this step. */
function passives(ctx: AIContext, spec: PharaohSpec, b: BossRuntime): boolean {
  const { world, enemy: e, dt } = ctx;
  if (spec.rage && b.phase === 1 && e.hp <= e.maxHp * spec.rage.at) {
    b.phase = 2;
    e.enraged = true;
    world.events.push({ type: 'bossPhase', enemyId: e.id, phase: 2, x: e.x, y: e.y });
  }
  if (spec.heal && e.sinceHit >= spec.heal.after && e.hp < e.maxHp) {
    if (e.sinceHit - dt < spec.heal.after) world.events.push({ type: 'bossFx', enemyId: e.id, fx: 'heal', x: e.x, y: e.y });
    e.hp = Math.min(e.maxHp, e.hp + spec.heal.perSecond * dt);
  }
  if (spec.rewind) {
    // one HP sample every 0.25 s, the oldest is `seconds` ago
    if (Math.floor((b.timer - dt) * 4) !== Math.floor(b.timer * 4) || b.log.length === 0) {
      b.log.push(e.hp);
      if (b.log.length > spec.rewind.seconds * 4 + 1) b.log.shift();
    }
    if (!b.used && e.hp <= e.maxHp * spec.rewind.at) {
      b.used = true;
      e.hp = Math.max(e.hp, b.log[0] ?? e.hp);
      world.events.push({ type: 'bossFx', enemyId: e.id, fx: 'rewind', x: e.x, y: e.y });
    }
  }
  if (spec.revive !== undefined) {
    if (!b.used) e.undying = true;
    if (!b.used && e.hp <= 1) {
      b.used = true;
      e.undying = false;
      e.hp = Math.round(e.maxHp * spec.revive);
      cancelMove(e);
      e.attackTimer = 1.2;
      world.events.push({ type: 'bossFx', enemyId: e.id, fx: 'revive', x: e.x, y: e.y });
      return false;
    }
  }
  return true;
}

// ------------------------------------------------------------------ choosing and starting moves

function ownAlive(world: World, ownerId: string, typeId: string): number {
  let n = 0;
  for (const o of world.enemies.values()) if (o.ownerId === ownerId && o.typeId === typeId && o.state !== 'dead') n++;
  return n;
}

function pickMove(ctx: AIContext, spec: PharaohSpec, b: BossRuntime): number {
  const pool: number[] = [];
  spec.moves.forEach((m, i) => {
    if (i === b.stage && spec.moves.length > 1) return;
    if (m.kind === 'summon' && ownAlive(ctx.world, ctx.enemy.id, m.id) >= m.max) return;
    pool.push(i);
  });
  return pool.length ? ctx.world.rng.pick(pool) : 0;
}

function start(ctx: AIContext, spec: PharaohSpec, b: BossRuntime, index: number): void {
  const { world, enemy: e } = ctx;
  const m = spec.moves[index];
  if (!m) return;
  b.move = index;
  b.attack = m.kind;
  b.step = 0;
  b.timer = 0;
  b.hitWall = false;
  b.angle = ctx.angle;
  b.path = [];
  e.aimAngle = ctx.angle;
  e.veiled = m.kind === 'gaze'; // Amun shows himself for every telegraph
  switch (m.kind) {
    case 'pounce':
    case 'slam': {
      const k = Math.min(1, m.reach / Math.max(1, ctx.dist));
      b.targetX = e.x + (ctx.target.x - e.x) * k;
      b.targetY = e.y + (ctx.target.y - e.y) * k;
      if (m.kind === 'slam') addMark(world, e, 'shadow', b.targetX, b.targetY, m.radius, m.tele, { damage: m.damage });
      break;
    }
    case 'teleport': {
      const spot = teleportSpot(ctx, m.to);
      b.targetX = spot.x;
      b.targetY = spot.y;
      addMark(world, e, 'portal', spot.x, spot.y, 12, m.tele, {});
      break;
    }
    case 'lane': {
      // a lane through the player, across the room (horizontal or vertical), serpent from one wall to the other
      const horizontal = world.rng.chance(0.5);
      const a = horizontal ? 0 : Math.PI / 2;
      const p = ctx.target;
      const back = rayToWall(world.grid, p.x, p.y, a + Math.PI, 600);
      const fwd = rayToWall(world.grid, p.x, p.y, a, 600);
      const flip = world.rng.chance(0.5);
      const x0 = p.x - Math.cos(a) * back;
      const y0 = p.y - Math.sin(a) * back;
      const x1 = p.x + Math.cos(a) * fwd;
      const y1 = p.y + Math.sin(a) * fwd;
      const mk = addMark(world, e, 'serpent', flip ? x1 : x0, flip ? y1 : y0, m.halfWidth, m.tele, { damage: m.damage, life: m.time });
      mk.x2 = flip ? x0 : x1;
      mk.y2 = flip ? y0 : y1;
      break;
    }
    default:
      break;
  }
  if (m.kind !== 'dive') stop(e);
  setAction(e, 'windup', m.tele);
  world.events.push({ type: 'bossAttack', enemyId: e.id, attack: m.kind, stage: 'telegraph', x: e.x, y: e.y });
}

// ------------------------------------------------------------------ release and run

function release(ctx: AIContext, spec: PharaohSpec, b: BossRuntime, m: PharaohMove): void {
  const { world, enemy: e } = ctx;
  switch (m.kind) {
    case 'homing': {
      for (let i = 0; i < m.count; i++) {
        const a = b.angle + (m.count > 1 ? -0.8 + (1.6 * i) / (m.count - 1) : 0);
        fireFan(ctx, { angle: a, count: 1, spreadDeg: 0, speed: m.speed, damage: m.damage, kind: m.bullet, homing: m.turn, lifetime: m.life });
      }
      break;
    }
    case 'traps':
    case 'zone': {
      const style = m.style;
      for (let i = 0; i < m.count; i++) {
        const spot = i === 0 && m.spread > 0 ? { x: ctx.target.x, y: ctx.target.y } : m.spread > 0 ? near(ctx, ctx.target.x, ctx.target.y, m.spread) : randomSpot(ctx, m.radius);
        const stagger = m.kind === 'traps' ? (m.stagger ?? 0) * i : 0;
        addMark(world, e, style, spot.x, spot.y, m.radius, m.delay + stagger, m.kind === 'traps'
          ? { damage: m.damage, root: m.root ?? 0 }
          : { life: m.life, slow: m.slow, dot: m.dot });
      }
      break;
    }
    case 'summon': {
      const n = Math.min(m.count, m.max - ownAlive(world, e.id, m.id));
      for (let i = 0; i < n; i++) {
        // shield wall: a row between the king and the player; otherwise a circle around the boss
        const a = m.line ? b.angle : (i / n) * Math.PI * 2;
        const side = m.line ? (i - (n - 1) / 2) * 14 : 0;
        const x = m.line ? e.x + Math.cos(a) * 26 - Math.sin(a) * side : e.x + Math.cos(a) * 22;
        const y = m.line ? e.y + Math.sin(a) * 26 + Math.cos(a) * side : e.y + Math.sin(a) * 22;
        const spot = boxHitsWall(world.grid, x, y, 6, 6) ? { x: e.x, y: e.y } : { x, y };
        const h = spawnEnemy(world, m.id, spot.x, spot.y);
        if (h) {
          h.ownerId = e.id;
          h.attackTimer = 0.8 + i * 0.15;
        }
      }
      break;
    }
    case 'teleport':
      e.x = b.targetX;
      e.y = b.targetY;
      b.angle = Math.atan2(ctx.target.y - e.y, ctx.target.x - e.x);
      e.aimAngle = b.angle;
      break;
    case 'gust': {
      const half = (m.coneDeg / 2) * DEG_TO_RAD;
      for (const p of alive(world)) {
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        if (distSq(p.x, p.y, e.x, e.y) > (m.range + PLAYER_HURT_RADIUS) ** 2 || Math.abs(angleDiff(a, b.angle)) > half) continue;
        damagePlayer(world, p, m.damage);
        p.pushX = Math.cos(a) * m.push;
        p.pushY = Math.sin(a) * m.push;
        p.pushTimer = m.time;
      }
      world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'breath', x: e.x, y: e.y });
      break;
    }
    case 'pull': {
      const ex = e.x + Math.cos(b.angle) * m.range;
      const ey = e.y + Math.sin(b.angle) * m.range;
      const reach = m.halfWidth + PLAYER_HURT_RADIUS;
      for (const p of alive(world)) {
        if (distSqToSegment(p.x, p.y, e.x, e.y, ex, ey) > reach * reach) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        const go = Math.max(0, d - e.radius - 10);
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        p.pushX = Math.cos(a) * m.speed;
        p.pushY = Math.sin(a) * m.speed;
        p.pushTimer = go / m.speed;
        b.hitWall = true;
      }
      break;
    }
    case 'breath': {
      const half = (m.coneDeg / 2) * DEG_TO_RAD;
      const reach = m.range + PLAYER_HURT_RADIUS;
      for (const p of alive(world)) {
        if (distSq(p.x, p.y, e.x, e.y) > reach * reach) continue;
        if (Math.abs(angleDiff(Math.atan2(p.y - e.y, p.x - e.x), b.angle)) <= half) damagePlayer(world, p, m.damage);
      }
      world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'breath', x: e.x, y: e.y });
      break;
    }
    case 'reflect':
      e.reflecting = true;
      break;
    case 'darkness':
      e.auxTimer = m.time;
      break;
    case 'dive':
      e.hidden = true; // out of reach: cannot be hit, touched or targeted
      break;
    default:
      break;
  }
  void spec;
}

function run(ctx: AIContext, spec: PharaohSpec, b: BossRuntime, m: PharaohMove, speedK: number): void {
  const { world, enemy: e, dt } = ctx;
  switch (m.kind) {
    case 'pounce': {
      const left = m.time - b.timer;
      if (left > 0) {
        const k = 1 / Math.max(left, dt);
        e.moveX = (b.targetX - e.x) * k;
        e.moveY = (b.targetY - e.y) * k;
        return;
      }
      stop(e);
      area(world, e.x, e.y, m.radius, m.damage);
      world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slam', x: e.x, y: e.y });
      return end(ctx, spec, b);
    }
    case 'charge':
      moveAt(e, b.angle, m.speed * speedK);
      if (!b.hitWall) {
        const hit = touching(world, e);
        if (hit) b.hitWall = true;
        for (const p of hit ?? []) damagePlayer(world, p, m.damage);
      }
      if (b.timer >= m.time) end(ctx, spec, b);
      return;
    case 'fan':
      stop(e);
      if (b.timer >= b.step * m.every) {
        b.step++;
        const a = Math.atan2(ctx.target.y - e.y, ctx.target.x - e.x);
        e.aimAngle = a;
        fireFan(ctx, { angle: a, count: m.count, spreadDeg: m.spreadDeg, speed: m.speed, damage: m.damage, kind: m.bullet });
        world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'spread', x: e.x, y: e.y });
      }
      if (b.step >= m.volleys) end(ctx, spec, b);
      return;
    case 'ring':
      stop(e);
      if (b.timer >= b.step * m.every) {
        b.step++;
        fireFan(ctx, { angle: world.rng.range(0, Math.PI * 2), count: m.count, spreadDeg: 360, gap: m.gap, gapStart: world.rng.int(0, m.count - 1), speed: m.speed, damage: m.damage, kind: m.bullet });
        world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'ring', x: e.x, y: e.y });
      }
      if (b.step >= m.rings) end(ctx, spec, b);
      return;
    case 'beam': {
      stop(e);
      if (m.spinFull) b.angle += m.sweepDegPerSec * DEG_TO_RAD * dt;
      else if (m.sweepDegPerSec > 0) b.angle = turnToward(b.angle, ctx.angle, m.sweepDegPerSec * DEG_TO_RAD * dt);
      e.aimAngle = b.angle;
      if (b.timer >= b.step * 0.2) {
        b.step++;
        const len = rayToWall(world.grid, e.x, e.y, b.angle, 600);
        const ex = e.x + Math.cos(b.angle) * len;
        const ey = e.y + Math.sin(b.angle) * len;
        const reach = m.halfWidth + PLAYER_HURT_RADIUS;
        for (const p of alive(world)) if (distSqToSegment(p.x, p.y, e.x, e.y, ex, ey) <= reach * reach) damagePlayer(world, p, m.tickDamage, { dot: true });
      }
      if (b.timer >= m.time) end(ctx, spec, b);
      return;
    }
    case 'teleport': {
      const t = m.thrust;
      if (!t) return end(ctx, spec, b);
      stop(e);
      // a short thrust wind-up after stepping out of the portal (impact circle shown), then the hit
      b.angle = b.step === 0 ? Math.atan2(ctx.target.y - e.y, ctx.target.x - e.x) : b.angle;
      e.aimAngle = b.angle;
      b.targetX = e.x + Math.cos(b.angle) * t.reach;
      b.targetY = e.y + Math.sin(b.angle) * t.reach;
      if (b.step === 0 && b.timer >= 0.1) b.step = 1;
      if (b.step === 1 && b.timer >= t.tele) {
        b.step = 2;
        area(world, b.targetX, b.targetY, t.radius, t.damage);
        world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slash', x: b.targetX, y: b.targetY });
      }
      if (b.step === 2 && b.timer >= t.tele + 0.25) end(ctx, spec, b);
      return;
    }
    case 'pull': {
      stop(e);
      if (b.timer < 0.3) return;
      // straight into the combo
      const then = b.hitWall ? m.then : -1;
      end(ctx, spec, b);
      if (then >= 0) start(ctx, spec, b, then);
      return;
    }
    case 'melee': {
      const i = Math.floor(b.step / 2);
      if (b.step % 2 === 0) {
        stop(e);
        if (b.timer < 0.02) b.angle = ctx.angle;
        e.aimAngle = b.angle;
        b.targetX = e.x + Math.cos(b.angle) * m.reach;
        b.targetY = e.y + Math.sin(b.angle) * m.reach;
        if (b.timer >= (i === 0 ? 0.05 : m.gap)) {
          b.step++;
          b.timer = 0;
          b.hitWall = false;
        }
        return;
      }
      moveAt(e, b.angle, m.lunge * speedK);
      if (!b.hitWall) {
        b.hitWall = true;
        area(world, e.x + Math.cos(b.angle) * m.reach, e.y + Math.sin(b.angle) * m.reach, m.radius, m.damage);
        world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slash', x: e.x, y: e.y });
      }
      if (b.timer >= 0.12) {
        b.step++;
        b.timer = 0;
        if (b.step >= m.hits * 2) end(ctx, spec, b);
      }
      return;
    }
    case 'dive': {
      stop(e);
      if (b.step === 0 && b.timer >= m.up) {
        b.step = 1;
        b.timer = 0;
      }
      if (b.step === 1) {
        // the shadow follows the player…
        b.targetX = ctx.target.x;
        b.targetY = ctx.target.y;
        if (b.timer >= m.track) {
          b.step = 2;
          b.timer = 0;
        }
        return;
      }
      if (b.step === 2 && b.timer >= m.lock) {
        // …stops, then he lands on it
        if (!boxHitsWall(world.grid, b.targetX, b.targetY, e.radius, e.radius)) {
          e.x = b.targetX;
          e.y = b.targetY;
        }
        e.hidden = false;
        area(world, b.targetX, b.targetY, m.radius, m.damage);
        world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slam', x: b.targetX, y: b.targetY });
        end(ctx, spec, b);
      }
      return;
    }
    case 'gaze':
      gaze(world, e, m);
      if (b.timer >= m.time) end(ctx, spec, b);
      return;
    case 'reflect':
      stop(e);
      if (b.timer >= m.time) end(ctx, spec, b);
      return;
    case 'lane':
      stop(e);
      if (b.timer >= m.time) end(ctx, spec, b);
      return;
    case 'slam':
      stop(e);
      if (b.timer >= 0.35) end(ctx, spec, b);
      return;
    default:
      stop(e);
      if (b.timer >= 0.35) end(ctx, spec, b);
      return;
  }
}

function end(ctx: AIContext, spec: PharaohSpec, b: BossRuntime): void {
  const e = ctx.enemy;
  b.stage = b.move;
  b.lastAttack = b.attack;
  b.attack = null;
  e.reflecting = false;
  e.hidden = false;
  e.veiled = spec.invisible === true;
  stop(e);
  setAction(e, 'move');
  e.attackTimer = ctx.world.rng.range(spec.rest[0], spec.rest[1]) * (b.phase === 2 ? 0.75 : 1);
}

// ------------------------------------------------------------------ Wadjet's gaze

/** While her eyes glow (telegraph) auto-aim ignores her; during the gaze, facing her turns you to stone. */
function gaze(world: World, e: EnemyState, m: Extract<PharaohMove, { kind: 'gaze' }>): void {
  e.veiled = true;
  if (e.action !== 'attack') return;
  const fov = m.fovDeg * DEG_TO_RAD;
  for (const p of alive(world)) {
    if (p.stoneTimer > 0) continue;
    const toHer = Math.atan2(e.y - p.y, e.x - p.x);
    if (Math.abs(angleDiff(p.aimAngle, toHer)) > fov) continue;
    p.stoneTimer = m.stone;
    world.events.push({ type: 'bossFx', enemyId: e.id, fx: 'stone', x: p.x, y: p.y });
  }
}

// ------------------------------------------------------------------ helpers

function alive(world: World): PlayerState[] {
  return [...world.players.values()].filter((p) => p.state === 'alive');
}

function touching(world: World, e: EnemyState): PlayerState[] | null {
  const r = e.radius + PLAYER_HURT_RADIUS + 2;
  const hit = alive(world).filter((p) => distSq(p.x, p.y, e.x, e.y) <= r * r);
  return hit.length ? hit : null;
}

function area(world: World, x: number, y: number, radius: number, damage: number): void {
  const r = radius + PLAYER_HURT_RADIUS;
  for (const p of alive(world)) if (distSq(p.x, p.y, x, y) <= r * r) damagePlayer(world, p, damage);
}

export function addMark(
  world: World,
  e: EnemyState,
  style: MarkStyle,
  x: number,
  y: number,
  radius: number,
  delay: number,
  o: { damage?: number; life?: number; slow?: number; dot?: number; root?: number },
): MarkState {
  const mark: MarkState = {
    id: world.ids.next('mark'),
    ownerId: e.id,
    style,
    x,
    y,
    x2: x,
    y2: y,
    radius,
    delay,
    delayTotal: delay,
    life: o.life ?? 0,
    lifeTotal: o.life ?? 0,
    damage: o.damage ?? 0,
    slow: o.slow ?? 0,
    dot: o.dot ?? 0,
    root: o.root ?? 0,
    hitIds: [],
    dotTimer: 0,
  };
  world.marks.push(mark);
  return mark;
}

/** The room the boss stands in. */
export function roomOf(world: World, x: number, y: number): RoomData | null {
  const d = world.dungeon;
  return d?.rooms.find((r) => pointInRoom(r, d.grid.tileSize, x, y)) ?? null;
}

function randomSpot(ctx: AIContext, radius: number): { x: number; y: number } {
  const { world, enemy: e } = ctx;
  const room = roomOf(world, e.x, e.y);
  const ts = world.grid.tileSize;
  for (let i = 0; i < 20 && room; i++) {
    const x = world.rng.range((room.x0 + 1) * ts, room.x1 * ts);
    const y = world.rng.range((room.y0 + 1) * ts, room.y1 * ts);
    if (!boxHitsWall(world.grid, x, y, Math.min(radius, 6), Math.min(radius, 6))) return { x, y };
  }
  return near(ctx, ctx.target.x, ctx.target.y, 60);
}

function near(ctx: AIContext, cx: number, cy: number, spread: number): { x: number; y: number } {
  const { world } = ctx;
  for (let i = 0; i < 12; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const d = world.rng.range(spread * 0.3, spread);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    if (!boxHitsWall(world.grid, x, y, 4, 4)) return { x, y };
  }
  return { x: cx, y: cy };
}

/** Where a teleport lands: behind the player, anywhere in the room, or close by (never in a wall). */
function teleportSpot(ctx: AIContext, to: 'behind' | 'random' | 'near'): { x: number; y: number } {
  const { world, enemy: e, target: p } = ctx;
  const free = (x: number, y: number): boolean => !boxHitsWall(world.grid, x, y, e.radius + 1, e.radius + 1) && distSq(x, y, p.x, p.y) > 18 * 18;
  if (to === 'behind') {
    for (const d of [34, 26, 42]) {
      const x = p.x + Math.cos(ctx.angle) * d;
      const y = p.y + Math.sin(ctx.angle) * d;
      if (free(x, y)) return { x, y };
    }
  }
  if (to === 'random') {
    const s = randomSpot(ctx, e.radius);
    if (free(s.x, s.y)) return s;
  }
  for (let i = 0; i < 16; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const x = p.x + Math.cos(a) * 40;
    const y = p.y + Math.sin(a) * 40;
    if (free(x, y)) return { x, y };
  }
  return { x: e.x, y: e.y };
}
