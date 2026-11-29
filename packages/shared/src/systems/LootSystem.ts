import { ELITE, getEnemy } from '../config/enemies';
import type { DropTable } from '../config/enemies';
import { LOOT } from '../config/loot';
import { moveAndCollide } from '../movement/collideBox';
import type { EnemyState } from '../types/EnemyState';
import type { PickupKind, PickupState } from '../types/PickupState';
import type { PlayerState } from '../types/PlayerState';
import { distSq } from '../util/math';
import type { World } from '../world/World';
import { applyKnockback } from './DamageRules';
import { spawnEnemy } from './spawnEnemy';

/** Mini slimes pop out this far from the parent, px. */
const SPLIT_OFFSET = 5;
const SPLIT_PUSH = 10;
const PICKUP_HALF = 2;

/**
 * Enemy deaths → drops (energy orbs, coins, potions) and slime splits, then removal.
 * Pickups scatter, fly to a nearby player (magnet) and are collected.
 */
export class LootSystem {
  update(world: World, dt: number): void {
    this.processDeaths(world);
    this.updatePickups(world, dt);
  }

  dropLoot(world: World, x: number, y: number, table: DropTable, multiplier = 1): void {
    for (let m = 0; m < multiplier; m++) {
      const energy = world.rng.int(table.energyMin, table.energyMax);
      for (let i = 0; i < energy; i++) this.spawnPickup(world, 'energy', LOOT.energyOrbValue, x, y);
      if (world.rng.chance(table.coinChance)) this.spawnPickup(world, 'coin', LOOT.coinValue, x, y);
      if (world.rng.chance(table.potionChance)) this.spawnPickup(world, 'potion', LOOT.potionHeal, x, y);
    }
  }

  private processDeaths(world: World): void {
    const dead: EnemyState[] = [];
    for (const e of world.enemies.values()) if (e.state === 'dead') dead.push(e);
    for (const e of dead) {
      world.enemies.delete(e.id);
      const config = getEnemy(e.typeId);
      if (!config) continue;
      this.dropLoot(world, e.x, e.y, config.drops, e.elite ? ELITE.dropMultiplier : 1);

      const ai = config.ai;
      if (ai.behaviour === 'slime' && ai.splitInto) {
        const count = ai.splitCount ?? 2;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + world.rng.range(-0.4, 0.4);
          const child = spawnEnemy(
            world,
            ai.splitInto,
            e.x + Math.cos(a) * SPLIT_OFFSET,
            e.y + Math.sin(a) * SPLIT_OFFSET,
            { instant: true, elite: e.elite },
          );
          if (child) {
            applyKnockback(child, a, SPLIT_PUSH);
            child.attackTimer = 0.6; // brief pause before the minis start hopping
          }
        }
      }
    }
  }

  private spawnPickup(world: World, kind: PickupKind, value: number, x: number, y: number): void {
    const a = world.rng.range(-Math.PI, Math.PI);
    const speed = world.rng.range(LOOT.scatterMin, LOOT.scatterMax);
    const p: PickupState = {
      id: world.ids.next('pickup'),
      kind,
      value,
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      targetId: null,
      speed: 0,
    };
    world.pickups.set(p.id, p);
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
      case 'energy':
        player.energy = Math.min(player.maxEnergy, player.energy + p.value);
        break;
      case 'coin':
        player.coins += p.value;
        break;
      case 'potion':
        player.hp = Math.min(player.maxHp, player.hp + p.value);
        break;
    }
    world.events.push({ type: 'pickup', playerId: player.id, kind: p.kind, value: p.value, x: p.x, y: p.y });
  }
}

/** Potions are only picked up when hurt (they wait on the floor otherwise). */
function wants(player: PlayerState, p: PickupState): boolean {
  return p.kind !== 'potion' || player.hp < player.maxHp;
}
