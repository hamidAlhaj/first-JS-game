import type Phaser from 'phaser';
import { BOSS, BOSS_FX, GAME_WIDTH, getBossProfile } from '@alaa/shared';
import { Theme } from '../config/theme';
import { label } from './text';

const BAR = { w: 180, h: 6, y: 28 } as const;

/** Boss health bar at the top of the screen with the boss's name. Hidden when no boss is around. */
export class BossBar {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly name: Phaser.GameObjects.Text;
  private shown = -1;

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics();
    this.name = label(scene, GAME_WIDTH / 2, BAR.y - 8, '', {
      size: 8,
      color: '#ff8a8a',
      stroke: true,
    }).setVisible(false);
  }

  /** `info` = null hides the bar. `fill` is shown smoothly (0..1). */
  update(info: { typeId: string; hp: number; maxHp: number; phase: 1 | 2; appear: number } | null): void {
    const g = this.g.clear();
    if (!info) {
      this.name.setVisible(false);
      this.shown = -1;
      return;
    }
    const target = Math.max(0, info.hp / info.maxHp);
    // fill animates (intro: grows from empty; damage: drains a bit behind)
    this.shown = this.shown < 0 ? 0 : this.shown + (target - this.shown) * 0.15;
    const x = GAME_WIDTH / 2 - BAR.w / 2;
    const profile = getBossProfile(info.typeId);
    const text = `${profile.name.toUpperCase()}, ${profile.title}`;
    if (this.name.text !== text) this.name.setText(text);
    this.name.setVisible(true).setAlpha(info.appear);
    g.setAlpha(info.appear);
    g.fillStyle(0x000000, 0.7).fillRect(x - 2, BAR.y - 2, BAR.w + 4, BAR.h + 4);
    g.fillStyle(0x3a0c0c, 1).fillRect(x, BAR.y, BAR.w, BAR.h);
    g.fillStyle(0xffffff, 0.5).fillRect(x, BAR.y, BAR.w * Math.max(this.shown, target), BAR.h); // recent damage
    g.fillStyle(info.phase === 2 ? 0xff3b3b : BOSS_FX.glowColor, 1).fillRect(x, BAR.y, BAR.w * Math.min(this.shown, target), BAR.h);
    g.fillStyle(0xffffff, 0.25).fillRect(x, BAR.y, BAR.w * Math.min(this.shown, target), 1);
    // phase 2 threshold marker
    g.fillStyle(0xffffff, 0.8).fillRect(x + BAR.w * BOSS.phase2At, BAR.y - 1, 1, BAR.h + 2);
    g.lineStyle(1, info.phase === 2 ? 0xff3b3b : Theme.buttonStroke, 0.8).strokeRect(x - 2, BAR.y - 2, BAR.w + 4, BAR.h + 4);
  }
}
