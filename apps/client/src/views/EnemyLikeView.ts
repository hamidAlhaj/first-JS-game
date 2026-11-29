/** What GameScene needs from any enemy view (normal enemies and the boss). */
export interface EnemyLikeView {
  readonly id: string;
  readonly snapshot: { key: string; scale: number; x: number; y: number; flipX: boolean };
  capturePrevious(): void;
  render(alpha: number, timeMs: number): void;
  flash(): void;
  squash(): void;
  enrage(): void;
  destroy(): void;
}
