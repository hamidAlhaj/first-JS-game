import { ELITE, getEnemy } from '../config/enemies';
import { LOOT } from '../config/loot';
import { moveAndCollide } from '../movement/collideBox';
import type { EnemyState } from '../types/EnemyState';
import type { PickupState } from '../types/PickupState';
import type { PlayerState } from '../types/PlayerState';
import { distSq } from '../util/math';
import type { World } from '../world/World';
import { dropLoot } from './drops';
import { farFromPlayers, spawnEnemy } from './spawnEnemy';

const PICKUP_HALF = 2;

/**
 * Enemy deaths → drops (ammo boxes, coins, potions), then removal.
 * Pickups scatter, fly to a nearby player (magnet) and are collected.
 */
export class LootSystem {
  update(world: World, dt: number): void {
    this.processDeaths(world);
    this.updatePickups(world, dt);
  }

  private processDeaths(world: World): void {
    const dead: EnemyState[] = [];
    for (const e of world.enemies.values()) if (e.state === 'dead') dead.push(e);
    for (const e of dead) {
      world.enemies.delete(e.id);
      const config = getEnemy(e.typeId);
      if (!config) continue;
      dropLoot(world, e.x, e.y, config.drops, e.elite ? ELITE.dropMultiplier : 1);
      if (config.splitInto) {
        const n = config.splitInto.count;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + world.rng.range(-0.4, 0.4);
          const x = e.x + Math.cos(a) * 6;
          const y = e.y + Math.sin(a) * 6;
          // fairness: next to a player they appear with the normal (harmless) spawn effect
          const child = spawnEnemy(world, config.splitInto.id, x, y, { instant: farFromPlayers(world, x, y), elite: e.elite });
          if (child) child.attackTimer = 0.6;
        }
      }

    }
  }

  private updatePickups(world: World, dt: number): void {
    const collected: string[] = [];
    for (const p of world.pickups.values()) {
      const target = p.targetId ? world.players.get(p.targetId) : undefined;
      if (target && target.state === 'alive' && wants(target, p)) {
        p.speed = Math.min(LOOT.magnetSpeed, p.speed + LOOT.magnetAcceleration * dt);
        const a = Math.atan2(target.y - p.y, target.x - p.x);
        p.x += Math.cos(a) * p.speed * dt; // flies over walls toward the player
        p.y += Math.sin(a) * p.speed * dt;
        if (distSq(p.x, p.y, target.x, target.y) <= LOOT.collectRadius * LOOT.collectRadius) {
          this.collect(world, target, p);
          collected.push(p.id);
        }
        continue;
      }
      p.targetId = null;
      p.speed = 0;
      // scatter with friction, blocked by walls
      const box = { x: p.x, y: p.y, halfW: PICKUP_HALF, halfH: PICKUP_HALF };
      moveAndCollide(world.grid, box, p.vx * dt, p.vy * dt);
      p.x = box.x;
      p.y = box.y;
      const decay = Math.exp(-LOOT.scatterDecay * dt);
      p.vx *= decay;
      p.vy *= decay;
      // magnet: nearest living player in range that can use it
      let best: PlayerState | null = null;
      let bestD = LOOT.magnetRange * LOOT.magnetRange;
      for (const pl of world.players.values()) {
        if (pl.state !== 'alive' || !wants(pl, p)) continue;
        const d = distSq(p.x, p.y, pl.x, pl.y);
        if (d <= bestD) {
          best = pl;
          bestD = d;
        }
      }
      if (best) p.targetId = best.id;
    }
    for (const id of collected) world.pickups.delete(id);
  }

  private collect(world: World, player: PlayerState, p: PickupState): void {
    switch (p.kind) {
      case 'ammo':
        player.ammo = Math.min(player.maxAmmo, player.ammo + p.value);
        break;
      case 'coin':
        player.coins += p.value;
        break;
      case 'potion':
        player.hp = Math.min(player.maxHp, player.hp + p.value);
        break;
      case 'armor':
        player.shield = Math.min(player.maxShield, player.shield + p.value);
        break;
    }
    world.events.push({ type: 'pickup', playerId: player.id, kind: p.kind, value: p.value, x: p.x, y: p.y });
  }
}

/** Potions / armor pieces are only picked up when needed (they wait on the floor otherwise). */
function wants(player: PlayerState, p: PickupState): boolean {
  if (p.kind === 'potion') return player.hp < player.maxHp;
  if (p.kind === 'armor') return player.shield < player.maxShield;
  return true;
}
