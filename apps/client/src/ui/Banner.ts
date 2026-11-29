import type Phaser from 'phaser';
import { BANNER, GAME_WIDTH } from '@alaa/shared';
import { Theme } from '../config/theme';

/** Centre-screen announcement (level name, "Wave 2/3", "Room cleared"). One at a time. */
export class Banner {
  private readonly title: Phaser.GameObjects.Text;
  private readonly sub: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {
    this.title = scene.add
      .text(GAME_WIDTH / 2, BANNER.y, '', {
        fontFamily: Theme.fontFamily,
        fontSize: '14px',
        color: Theme.accent,
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setResolution(4)
      .setVisible(false);
    this.sub = scene.add
      .text(GAME_WIDTH / 2, BANNER.y + 14, '', {
        fontFamily: Theme.fontFamily,
        fontSize: '8px',
        color: Theme.text,
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setResolution(4)
      .setVisible(false);
  }

  show(title: string, subtitle = '', color: string = Theme.accent): void {
    for (const t of [this.title, this.sub]) this.scene.tweens.killTweensOf(t);
    this.title.setText(title).setColor(color).setAlpha(1).setVisible(true);
    this.sub.setText(subtitle).setAlpha(1).setVisible(subtitle !== '');
    this.scene.tweens.add({
      targets: [this.title, this.sub],
      alpha: 0,
      delay: BANNER.holdMs,
      duration: BANNER.fadeMs,
    });
  }
}
