import type { ChestContent } from '../config/dungeon';
import type { RoomType } from '../world/Dungeon';
import type { BossAttack } from './EnemyState';
import type { MarkStyle } from './MarkState';

export type BossFx = 'heal' | 'rewind' | 'revive' | 'rage' | 'stone' | 'choice' | 'armor' | 'defeat' | 'core' | 'break' | 'gaze';
import type { PickupKind } from './PickupState';

/** Which attack an enemy just performed (renderer: squash/stretch, sounds). */
export type EnemyAttackKind = 'hop' | 'burst' | 'leaf' | 'seeds' | 'ring' | 'slash' | 'dash' | 'shatter' | 'charge' | 'wall' | 'spread' | 'lob' | 'splash' | 'pistol' | 'explode' | 'slam' | 'breath';

/**
 * Things that happened during a logic step, for the renderer (effects, sounds, numbers).
 * Logic never depends on them; in Phase 2 the server can broadcast the same events.
 */
export type CombatEvent =
  | { type: 'shot'; ownerId: string; weaponId: string; x: number; y: number; angle: number }
  | { type: 'melee'; ownerId: string; weaponId: string; x: number; y: number; angle: number; arcDeg: number; range: number }
  | { type: 'swap'; ownerId: string; weaponId: string }
  | { type: 'enemySpawned'; targetId: string; typeId: string; x: number; y: number }
  | { type: 'enemyHit'; targetId: string; damage: number; x: number; y: number; angle: number }
  | { type: 'armorBlock'; targetId: string; x: number; y: number }
  | { type: 'enemyKilled'; targetId: string; typeId: string; elite: boolean; x: number; y: number }
  | { type: 'enemyAttack'; enemyId: string; kind: EnemyAttackKind; x: number; y: number }
  | { type: 'enemyEnraged'; enemyId: string; x: number; y: number }
  | { type: 'laser'; enemyId: string; x: number; y: number; x2: number; y2: number }
  | { type: 'playerHit'; targetId: string; shieldDamage: number; hpDamage: number; x: number; y: number; dot?: boolean }
  | { type: 'playerDied'; targetId: string }
  | { type: 'pickup'; playerId: string; kind: PickupKind; value: number; x: number; y: number }
  | { type: 'bulletCut'; x: number; y: number }
  | { type: 'bulletWall'; x: number; y: number }
  | { type: 'roomEntered'; roomId: string; roomType: RoomType; firstVisit: boolean; playerId: string }
  | { type: 'roomLocked'; roomId: string }
  | { type: 'waveStarted'; roomId: string; wave: number; waves: number }
  | { type: 'roomCleared'; roomId: string; x: number; y: number }
  | { type: 'chestOpened'; chestId: string; content: ChestContent; x: number; y: number }
  | { type: 'portalEntered'; playerId: string }
  | { type: 'bossIntro'; enemyId: string; x: number; y: number }
  | { type: 'bossPhase'; enemyId: string; phase: 2; x: number; y: number }
  /** telegraph = wind-up starts, release = the attack happens, wall = Charge hit a wall. */
  | { type: 'bossAttack'; enemyId: string; attack: BossAttack; stage: 'telegraph' | 'release' | 'wall'; x: number; y: number }
  | { type: 'bossDefeated'; enemyId: string; x: number; y: number }
  | { type: 'skillStarted'; playerId: string; skillId: string; x: number; y: number; angle: number }
  | { type: 'skillEnded'; playerId: string; skillId: string; x: number; y: number }
  /** Chain lightning path: points[0] is the caster, then each enemy hit in order. */
  /** A hit on an immune enemy (Amistab's armor): "IMMUNE". */
  | { type: 'immune'; targetId: string; x: number; y: number }
  /** A player bullet bounced off a reflecting enemy (Ma'at). */
  | { type: 'reflect'; enemyId: string; x: number; y: number }
  /** A floor mark went off (glyph trap, starfall, net...) or a serpent started its sweep. */
  | { type: 'markStrike'; markId: string; style: MarkStyle; x: number; y: number; radius: number }
  /** Pyramid boss specials (see BossFx). */
  | { type: 'bossFx'; enemyId: string; fx: BossFx; x: number; y: number }
  | { type: 'chainLightning'; playerId: string; points: { x: number; y: number }[]; targetIds: string[] };
