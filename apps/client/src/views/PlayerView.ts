import Phaser from 'phaser';
import type { HeroConfig, PlayerState } from '@alaa/shared';

const RUN_BOB_PX = 1;
const RUN_BOB_SPEED = 0.025;

/**
 * Displays a PlayerState. Holds no gameplay data: it only reads the state,
 * interpolating between the previous and current logic step for smooth rendering.
 */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private prevX: number;
  private prevY: number;
  private readonly hasAnims: boolean;

  constructor(
    scene: Phaser.Scene,
    private readonly state: PlayerState,
    private readonly hero: HeroConfig,
    textureKey: string,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.shadow = scene.add.ellipse(state.x, state.y, hero.hitboxWidth + 2, 4, 0x000000, 0.35);
    this.sprite = scene.add.sprite(state.x, state.y, textureKey).setOrigin(0.5, 1);
    // Real art (Aseprite) brings tagged animations: idle, run, hit, death, skill.
    // Placeholders have no Aseprite data, so only ask when the JSON was actually loaded.
    this.hasAnims =
      scene.cache.json.exists(textureKey) && this.sprite.anims.createFromAseprite(textureKey).length > 0;
  }

  /** Call at the start of every logic step, before the state changes. */
  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  /** Call every render frame. `alpha` is the fixed-timestep interpolation factor (0..1). */
  render(alpha: number, timeMs: number): void {
    const x = Phaser.Math.Linear(this.prevX, this.state.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, this.state.y, alpha);
    const feetY = y + this.hero.hitboxHeight / 2;

    let bob = 0;
    if (this.hasAnims) {
      this.sprite.play(this.state.moving ? 'run' : 'idle', true);
    } else if (this.state.moving) {
      bob = Math.round(Math.abs(Math.sin(timeMs * RUN_BOB_SPEED)) * -RUN_BOB_PX);
    }

    this.sprite.setPosition(x, feetY + bob);
    this.sprite.setFlipX(this.state.facing < 0);
    this.sprite.setDepth(feetY);
    this.shadow.setPosition(x, feetY);
    this.shadow.setDepth(feetY - 0.5);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
