import { LEVEL_COUNT } from '@alaa/shared';
/**
 * Optional URL overrides for testing: `?level=2` starts on level 2, `?seed=abc` fixes the dungeon.
 * Without `seed`, every run gets a fresh random seed.
 */
export interface RunParams {
  level: number | null;
  seed: string | null;
}

export function readRunParams(): RunParams {
  const q = new URLSearchParams(window.location.search);
  const level = Number(q.get('level'));
  return {
    level: Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT ? level : null,
    seed: q.get('seed'),
  };
}

export function randomSeed(): string {
  return Math.floor(Math.random() * 0x7fffffff).toString(36);
}
