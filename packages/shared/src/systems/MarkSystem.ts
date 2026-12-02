import { PLAYER_HURT_RADIUS } from '../config/combat';
import type { MarkState } from '../types/MarkState';
import { distSq } from '../util/math';
import type { World } from '../world/World';
import { damagePlayer } from './DamageRules';

/** Zone damage interval, s (no invulnerability frames, like lava). */
const DOT_INTERVAL = 0.25;

/**
 * Floor marks (types/MarkState.ts): telegraph → strike → optional lasting zone. Marks of a boss
 * that is gone vanish with it. Runs after the enemy AI.
 */
export class MarkSystem {
  update(world: World, dt: number): void {
    const keep: MarkState[] = [];
    for (const m of world.marks) {
      if (!world.enemies.has(m.ownerId)) continue;
      if (m.delay > 0) {
        m.delay -= dt;
        if (m.delay <= 0) this.strike(world, m);
        keep.push(m);
        continue;
      }
      if (m.style === 'serpent') this.serpent(world, m);
      else this.zone(world, m, dt);
      m.life -= dt;
      if (m.life > 0) keep.push(m);
    }
    world.marks = keep;
  }

  private strike(world: World, m: MarkState): void {
    world.events.push({ type: 'markStrike', markId: m.id, style: m.style, x: m.x, y: m.y, radius: m.radius });
    if (m.style === 'serpent' || (m.damage <= 0 && m.root <= 0)) return;
    const r = m.radius + PLAYER_HURT_RADIUS;
    for (const p of world.players.values()) {
      if (p.state !== 'alive' || distSq(p.x, p.y, m.x, m.y) > r * r) continue;
      if (m.damage > 0) damagePlayer(world, p, m.damage);
      if (m.root > 0) p.rootTimer = Math.max(p.rootTimer, m.root);
    }
  }

  /** Serpent head runs along the lane; touching it hits once. */
  private serpent(world: World, m: MarkState): void {
    const k = 1 - Math.max(0, m.life) / Math.max(0.01, m.lifeTotal);
    const hx = m.x + (m.x2 - m.x) * k;
    const hy = m.y + (m.y2 - m.y) * k;
    const r = m.radius + PLAYER_HURT_RADIUS;
    for (const p of world.players.values()) {
      if (p.state !== 'alive' || m.hitIds.includes(p.id) || distSq(p.x, p.y, hx, hy) > r * r) continue;
      m.hitIds.push(p.id);
      damagePlayer(world, p, m.damage);
    }
  }

  private zone(world: World, m: MarkState, dt: number): void {
    if (m.slow <= 0 && m.dot <= 0) return;
    m.dotTimer += dt;
    const burn = m.dotTimer >= DOT_INTERVAL;
    if (burn) m.dotTimer -= DOT_INTERVAL;
    const r = m.radius + PLAYER_HURT_RADIUS * 0.5;
    for (const p of world.players.values()) {
      if (p.state !== 'alive' || distSq(p.x, p.y, m.x, m.y) > r * r) continue;
      if (m.slow > 0) {
        p.slowAmount = p.slowTimer > 0 ? Math.max(p.slowAmount, m.slow) : m.slow;
        p.slowTimer = Math.max(p.slowTimer, 0.1);
      }
      if (m.dot > 0 && burn) damagePlayer(world, p, m.dot, { dot: true });
    }
  }
}
