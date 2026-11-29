/**
 * Things that happened during a logic step, for the renderer (effects, sounds, numbers).
 * Logic never depends on them; in Phase 2 the server can broadcast the same events.
 */
export type CombatEvent =
  | { type: 'shot'; ownerId: string; weaponId: string; x: number; y: number; angle: number }
  | { type: 'melee'; ownerId: string; weaponId: string; x: number; y: number; angle: number; arcDeg: number; range: number }
  | { type: 'swap'; ownerId: string; weaponId: string }
  | { type: 'enemyHit'; targetId: string; damage: number; x: number; y: number }
  | { type: 'enemyKilled'; targetId: string; typeId: string; x: number; y: number }
  | { type: 'playerHit'; targetId: string; shieldDamage: number; hpDamage: number; x: number; y: number }
  | { type: 'playerDied'; targetId: string }
  | { type: 'bulletCut'; x: number; y: number }
  | { type: 'bulletWall'; x: number; y: number };
