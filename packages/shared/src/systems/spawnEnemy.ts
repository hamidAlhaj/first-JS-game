import { getEnemy } from '../config/enemies';
import { getLevel } from '../config/levels';
import { FAIRNESS } from '../config/combat';
import { createEnemyState } from '../types/EnemyState';
import type { EnemySpawnOptions, EnemyState } from '../types/EnemyState';
import type { World } from '../world/World';

/** Adds an enemy to the world (with its spawn effect unless `instant`). */
export function spawnEnemy(
  world: World,
  typeId: string,
  x: number,
  y: number,
  options: EnemySpawnOptions = {},
): EnemyState | null {
  const config = getEnemy(typeId);
  if (!config) return null;
  const enemy = createEnemyState(world.ids.next('enemy'), config, x, y, options);
  world.enemies.set(enemy.id, enemy);
  world.events.push({ type: 'enemySpawned', targetId: enemy.id, typeId, x, y });
  return enemy;
}

/** Elite roll for the world's level (chance per level in config/levels.ts). */
export function rollElite(world: World): boolean {
  const chance = getLevel(world.level).eliteChance;
  return chance > 0 && world.rng.chance(chance);
}

/** Fairness: true if (x, y) is at least FAIRNESS.minSpawnDistance from every living player. */
export function farFromPlayers(world: World, x: number, y: number, min = FAIRNESS.minSpawnDistance): boolean {
  for (const p of world.players.values()) {
    if (p.state === 'alive' && (p.x - x) ** 2 + (p.y - y) ** 2 < min * min) return false;
  }
  return true;
}
