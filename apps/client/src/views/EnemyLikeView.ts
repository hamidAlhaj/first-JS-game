import type { EnemyAttackKind } from '@alaa/shared';

/** What GameScene needs from any enemy view (puppet monsters, the Banana Ape, Gravemaw). */
export interface EnemyLikeView {
  readonly id: string;
  capturePrevious(): void;
  render(alpha: number, timeMs: number): void;
  /** White hit flash. */
  flash(): void;
  /** An attack was released (enemyAttack event) — play the matching clip. */
  onAttack(kind: EnemyAttackKind | 'release'): void;
  enrage(): void;
  /** The enemy left the world: play its death; `done` turns true when the view can be destroyed. */
  die(): void;
  readonly done: boolean;
  destroy(): void;
}
