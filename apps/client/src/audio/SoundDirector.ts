import type { MusicTrackId } from './music';
import type { CombatEvent } from '@alaa/shared';
import { AudioSystem } from './AudioSystem';
import { SoundKeys } from './soundBank';

/** Enemy sounds fade out with distance from the listener (px). */
const HEARING_RANGE = 360;

/**
 * Turns game events into sound effects for the local player (the listener).
 * Keeps all event → sound decisions in one place, out of the scene code.
 */
export class SoundDirector {
  /** Set by the scene when the local player's sword connected this tick. */
  swordHitThisTick = false;

  constructor(
    private readonly listener: () => { id: string; x: number; y: number } | undefined,
    /** The level's own music track (played again after a boss falls). */
    private readonly levelTrack: MusicTrackId = 'level3',
  ) {}

  handle(e: CombatEvent): void {
    const me = this.listener();
    const near = (x: number, y: number): number => {
      if (!me) return 1;
      return Math.max(0, 1 - Math.hypot(x - me.x, y - me.y) / HEARING_RANGE);
    };
    switch (e.type) {
      case 'shot':
        AudioSystem.play(SoundKeys.Shoot, e.ownerId === me?.id ? 1 : 0.5);
        break;
      case 'melee':
        AudioSystem.play(SoundKeys.Swing);
        break;
      case 'enemyHit':
        AudioSystem.play(this.swordHitThisTick ? SoundKeys.SwordHit : SoundKeys.EnemyHit, near(e.x, e.y));
        break;
      case 'enemyKilled':
        AudioSystem.play(SoundKeys.EnemyDie, near(e.x, e.y));
        break;
      case 'armorBlock':
        AudioSystem.play(SoundKeys.ArmorBlock, near(e.x, e.y));
        break;
      case 'bulletCut':
        AudioSystem.play(SoundKeys.BulletCut);
        break;
      case 'enemyAttack':
        if (e.kind === 'slash' || e.kind === 'burst') AudioSystem.play(SoundKeys.BossSlam, near(e.x, e.y) * 0.7);
        else if (e.kind === 'leaf' || e.kind === 'seeds' || e.kind === 'ring') AudioSystem.play(SoundKeys.EnemyShoot, near(e.x, e.y));
        break;
      case 'enemySpawned':
        AudioSystem.play(SoundKeys.Spawn, near(e.x, e.y) * 0.6);
        break;
      case 'playerHit':
        if (e.targetId !== me?.id) break;
        AudioSystem.play(e.hpDamage > 0 ? SoundKeys.PlayerHurt : SoundKeys.ShieldHit);
        break;
      case 'playerDied':
        if (e.targetId === me?.id) AudioSystem.play(SoundKeys.PlayerDie);
        break;
      case 'pickup':
        if (e.playerId !== me?.id) break;
        AudioSystem.play(e.kind === 'coin' ? SoundKeys.Coin : e.kind === 'energy' ? SoundKeys.Energy : SoundKeys.Potion);
        break;
      case 'chestOpened':
        AudioSystem.play(SoundKeys.Chest);
        break;
      case 'roomLocked':
        AudioSystem.play(SoundKeys.DoorClose);
        break;
      case 'waveStarted':
        AudioSystem.play(SoundKeys.WaveStart);
        break;
      case 'roomCleared':
        AudioSystem.play(SoundKeys.DoorOpen);
        AudioSystem.play(SoundKeys.RoomClear);
        break;
      case 'swap':
        if (e.ownerId === me?.id) AudioSystem.play(SoundKeys.Swap);
        break;
      case 'skillStarted':
        AudioSystem.play(SoundKeys.Skill);
        break;
      case 'chainLightning':
        if (e.targetIds.length > 0) AudioSystem.play(SoundKeys.Chain);
        break;
      case 'bossIntro':
        AudioSystem.play(SoundKeys.BossRoar);
        AudioSystem.playMusic('boss');
        break;
      case 'bossAttack':
        if ((e.attack === 'slam' && e.stage === 'release') || e.stage === 'wall') AudioSystem.play(SoundKeys.BossSlam);
        break;
      case 'bossPhase':
        AudioSystem.play(SoundKeys.BossPhase);
        break;
      case 'bossDefeated':
        AudioSystem.play(SoundKeys.Explosion);
        AudioSystem.playMusic(this.levelTrack);
        break;
      case 'portalEntered':
        AudioSystem.play(SoundKeys.Portal);
        break;
      default:
        break;
    }
  }
}
