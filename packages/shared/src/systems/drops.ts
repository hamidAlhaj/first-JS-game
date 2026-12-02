import type { DropTable } from '../config/enemies';
import { LOOT } from '../config/loot';
import type { PickupKind, PickupState } from '../types/PickupState';
import type { World } from '../world/World';

/** Rolls a drop table (ammo boxes, coin, potion) `multiplier` times at (x, y). */
export function dropLoot(world: World, x: number, y: number, table: DropTable, multiplier = 1): void {
  for (let m = 0; m < multiplier; m++) {
    const ammo = world.rng.int(table.ammoMin, table.ammoMax);
    for (let i = 0; i < ammo; i++) spawnPickup(world, 'ammo', LOOT.ammoBoxValue, x, y);
    if (world.rng.chance(table.coinChance)) spawnPickup(world, 'coin', LOOT.coinValue, x, y);
    if (world.rng.chance(table.potionChance)) spawnPickup(world, 'potion', LOOT.potionHeal, x, y);
    if (table.armorChance && world.rng.chance(table.armorChance)) spawnPickup(world, 'armor', LOOT.armorValue, x, y);
  }
}

/** Drops one pickup with a random scatter velocity. */
export function spawnPickup(world: World, kind: PickupKind, value: number, x: number, y: number): PickupState {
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
  return p;
}
