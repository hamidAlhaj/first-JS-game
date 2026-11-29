import Phaser from 'phaser';
import { RENDER } from '@alaa/shared';
import type { EnemyState } from '@alaa/shared';
import { enemyTexture } from '../assets/entityTextures';

const HP_BAR_WIDTH = 16;

/** Displays an EnemyState: sprite, shadow, hit flash and a small HP bar while damaged. */
export class EnemyView {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly hpBar: Phaser.GameObjects.Graphics;
  private prevX: number;
  private prevY: number;
  private flashUntil = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: EnemyState,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.shadow = scene.add.ellipse(state.x, state.y, state.radius * 2, 4, 0x000000, 0.35);
    this.sprite = scene.add.image(state.x, state.y, enemyTexture(state.typeId)).setOrigin(0.5, 1);
    this.hpBar = scene.add.graphics();
  }

  get id(): string {
    return this.state.id;
  }

  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  flash(): void {
    this.flashUntil = this.scene.time.now + RENDER.hitFlashMs;
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const alive = s.state === 'alive';
    this.sprite.setVisible(alive);
    this.shadow.setVisible(alive);
    this.hpBar.setVisible(alive && s.hp < s.maxHp);
    if (!alive) return;

    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    this.sprite.setPosition(x, feetY).setDepth(feetY);
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.5);
    if (timeMs < this.flashUntil) this.sprite.setTintFill(0xffffff);
    else this.sprite.clearTint();

    if (s.hp < s.maxHp) {
      const top = feetY - this.sprite.height - 4;
      this.hpBar.clear();
      this.hpBar.fillStyle(0x000000, 0.7).fillRect(x - HP_BAR_WIDTH / 2 - 1, top - 1, HP_BAR_WIDTH + 2, 4);
      this.hpBar.fillStyle(0xe63946, 1).fillRect(x - HP_BAR_WIDTH / 2, top, (HP_BAR_WIDTH * s.hp) / s.maxHp, 2);
      this.hpBar.setDepth(feetY + 2);
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.hpBar.destroy();
  }
}
