import { DAMAGE_VARIANCE } from '../config/combat';
import { KNOCKBACK_DECAY, getEnemy } from '../config/enemies';
import { HEROES } from '../config/player';
import type { EnemyState } from '../types/EnemyState';
import type { PlayerState } from '../types/PlayerState';
import type { World } from '../world/World';

/**
 * Damage to a player: shield absorbs first, the rest goes to health.
 * Ignored while invulnerable. Starts invulnerability and resets shield regen.
 * Returns true if the hit landed.
 */
export interface PlayerDamageOptions {
  /** Damage over time (lava floor, fire stream): ignores and does not start hit invulnerability. */
  dot?: boolean;
  /** Goes straight to health (Ashfang's hits). */
  ignoreShield?: boolean;
}

export function damagePlayer(world: World, player: PlayerState, baseAmount: number, o: PlayerDamageOptions = {}): boolean {
  if (player.state !== 'alive' || player.skillInvulnerable || baseAmount <= 0) return false;
  if (player.invulnTimer > 0 && !o.dot) return false;
  const hero = HEROES[player.heroId];
  const amount = rollDamage(world, baseAmount);

  const shieldDamage = o.ignoreShield ? 0 : Math.min(player.shield, amount);
  // scripted fights (level 11 armor) never take the last HP
  const hpDamage = Math.min(world.nonLethal ? Math.max(0, player.hp - 1) : player.hp, amount - shieldDamage);
  player.shield -= shieldDamage;
  player.hp -= hpDamage;
  player.timeSinceHit = 0;
  player.shieldRegenProgress = 0;
  if (!o.dot) player.invulnTimer = hero?.hitInvulnerability ?? 0;

  world.events.push({ type: 'playerHit', targetId: player.id, shieldDamage, hpDamage, x: player.x, y: player.y, ...(o.dot ? { dot: true } : {}) });
  if (player.hp <= 0) {
    player.state = 'dead';
    world.events.push({ type: 'playerDied', targetId: player.id });
  }
  return true;
}

/** ±DAMAGE_VARIANCE around the base value, from the world's seeded RNG (same on server and clients). */
export function rollDamage(world: World, base: number): number {
  return Math.max(1, Math.round(base * world.rng.range(1 - DAMAGE_VARIANCE, 1 + DAMAGE_VARIANCE)));
}

/** Push an enemy `distance` px (in total, decaying) in direction `angle`. */
export function applyKnockback(enemy: EnemyState, angle: number, distance: number): void {
  if (distance <= 0) return;
  enemy.kbX += Math.cos(angle) * distance * KNOCKBACK_DECAY;
  enemy.kbY += Math.sin(angle) * distance * KNOCKBACK_DECAY;
}

/**
 * Damage to an enemy, hit from direction `angle` (the direction the hit travels).
 * Returns true if it died from this hit.
 */
export function damageEnemy(world: World, enemy: EnemyState, baseAmount: number, angle: number, knockback: number): boolean {
  if (enemy.state !== 'alive' || baseAmount <= 0) return false;
  if (enemy.immune) {
    world.events.push({ type: 'immune', targetId: enemy.id, x: enemy.x, y: enemy.y });
    return false;
  }
  const amount = rollDamage(world, baseAmount);
  enemy.sinceHit = 0;
  const floor = getEnemy(enemy.typeId)?.surrenders || enemy.undying ? 1 : 0;
  enemy.hp = Math.max(floor, enemy.hp - amount);
  world.events.push({ type: 'enemyHit', targetId: enemy.id, damage: amount, x: enemy.x, y: enemy.y, angle });
  if (enemy.hp <= 0) {
    enemy.state = 'dead';
    world.events.push({
      type: 'enemyKilled',
      targetId: enemy.id,
      typeId: enemy.typeId,
      elite: enemy.elite,
      x: enemy.x,
      y: enemy.y,
    });
    return true;
  }
  if (!getEnemy(enemy.typeId)?.boss) applyKnockback(enemy, angle, knockback); // bosses don't budge
  return false;
}

/** Per-step timers: invulnerability countdown and shield regeneration. */
export function tickPlayerVitals(player: PlayerState, dt: number): void {
  if (player.state !== 'alive') return;
  const hero = HEROES[player.heroId];
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.timeSinceHit += dt;

  if (!hero || player.shield >= player.maxShield) {
    player.shieldRegenProgress = 0;
    return;
  }
  if (player.timeSinceHit >= hero.shieldRegenDelay) {
    player.shieldRegenProgress += hero.shieldRegenPerSecond * dt;
    // small epsilon: 60 steps of 1/60 must add up to exactly one point
    while (player.shieldRegenProgress >= 1 - 1e-9 && player.shield < player.maxShield) {
      player.shield += 1;
      player.shieldRegenProgress = Math.max(0, player.shieldRegenProgress - 1);
    }
  }
}
