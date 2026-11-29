import { ELITE, getEnemy } from '../config/enemies';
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

/** Elite roll for the world's level (GAME_DESIGN: L2+, 10%). */
export function rollElite(world: World): boolean {
  return world.level >= ELITE.minLevel && world.rng.chance(ELITE.chance);
}
