import type Phaser from 'phaser';
import { DEG_TO_RAD, RENDER } from '@alaa/shared';
import type { CombatEvent } from '@alaa/shared';

const SLASH_COLOR = 0xf2f4ff;
const MUZZLE_COLOR = 0xfff6a8;
const SPARK_COLOR = 0xffffff;
const CUT_COLOR = 0xffd54a;
const DAMAGE_COLOR = '#ffffff';
const PLAYER_DAMAGE_COLOR = '#ff5a5a';
const SHIELD_DAMAGE_COLOR = '#c8d0dc';

/**
 * Short-lived visual effects driven by CombatEvents: muzzle flash, sword arc,
 * sparks, damage numbers. Everything is pooled.
 */
export class CombatEffects {
  private readonly numbers: Phaser.GameObjects.Text[] = [];
  private readonly sparks: Phaser.GameObjects.Arc[] = [];
  private readonly slash: Phaser.GameObjects.Graphics;
  private readonly muzzle: Phaser.GameObjects.Arc;
  private nextNumber = 0;
  private nextSpark = 0;

  constructor(private readonly scene: Phaser.Scene) {
    for (let i = 0; i < RENDER.damageNumberPool; i++) {
      this.numbers.push(
        scene.add
          .text(0, 0, '', {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: DAMAGE_COLOR,
            stroke: '#000000',
            strokeThickness: 2,
          })
          .setOrigin(0.5, 1)
          .setResolution(4)
          .setDepth(10_000)
          .setVisible(false),
      );
    }
    for (let i = 0; i < RENDER.sparkPool; i++) {
      this.sparks.push(scene.add.circle(0, 0, 3, SPARK_COLOR).setDepth(9_000).setVisible(false));
    }
    this.slash = scene.add.graphics().setDepth(9_500);
    this.muzzle = scene.add.circle(0, 0, 3, MUZZLE_COLOR).setDepth(9_000).setVisible(false);
  }

  handle(e: CombatEvent): void {
    switch (e.type) {
      case 'shot':
        this.muzzleFlash(e.x, e.y - RENDER.bulletLift);
        break;
      case 'melee':
        this.slashArc(e.x, e.y + RENDER.weaponHoldY, e.angle, e.arcDeg, e.range);
        break;
      case 'enemyHit':
        this.damageNumber(e.x, e.y - 14, `${e.damage}`, DAMAGE_COLOR);
        break;
      case 'playerHit':
        if (e.hpDamage > 0) this.damageNumber(e.x, e.y - 20, `-${e.hpDamage}`, PLAYER_DAMAGE_COLOR);
        else this.damageNumber(e.x, e.y - 20, `-${e.shieldDamage}`, SHIELD_DAMAGE_COLOR);
        break;
      case 'bulletCut':
        this.spark(e.x, e.y - RENDER.bulletLift, CUT_COLOR, 4);
        break;
      case 'bulletWall':
        this.spark(e.x, e.y - RENDER.bulletLift, SPARK_COLOR, 2);
        break;
      default:
        break;
    }
  }

  private muzzleFlash(x: number, y: number): void {
    const m = this.muzzle;
    this.scene.tweens.killTweensOf(m);
    m.setPosition(x, y).setScale(1).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: m,
      scale: 0.2,
      alpha: 0,
      duration: RENDER.muzzleFlashMs,
      onComplete: () => m.setVisible(false),
    });
  }

  private slashArc(x: number, y: number, angle: number, arcDeg: number, range: number): void {
    const g = this.slash;
    this.scene.tweens.killTweensOf(g);
    const half = (arcDeg / 2) * DEG_TO_RAD;
    g.clear();
    g.setAlpha(0.9).setVisible(true);
    g.lineStyle(3, SLASH_COLOR, 0.9);
    g.beginPath();
    g.arc(x, y, range - 4, angle - half, angle + half);
    g.strokePath();
    g.lineStyle(1, SLASH_COLOR, 0.5);
    g.beginPath();
    g.arc(x, y, range - 10, angle - half * 0.8, angle + half * 0.8);
    g.strokePath();
    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: RENDER.slashFadeMs,
      onComplete: () => g.setVisible(false),
    });
  }

  private spark(x: number, y: number, color: number, radius: number): void {
    const s = this.sparks[this.nextSpark];
    this.nextSpark = (this.nextSpark + 1) % this.sparks.length;
    if (!s) return;
    this.scene.tweens.killTweensOf(s);
    s.setPosition(x, y).setFillStyle(color).setRadius(radius).setScale(1).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: s,
      scale: 0.1,
      alpha: 0,
      duration: RENDER.sparkMs,
      onComplete: () => s.setVisible(false),
    });
  }

  private damageNumber(x: number, y: number, text: string, color: string): void {
    const t = this.numbers[this.nextNumber];
    this.nextNumber = (this.nextNumber + 1) % this.numbers.length;
    if (!t) return;
    this.scene.tweens.killTweensOf(t);
    t.setText(text).setColor(color).setPosition(Math.round(x), Math.round(y)).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: t,
      y: y - RENDER.damageNumberRisePx,
      alpha: 0,
      duration: RENDER.damageNumberMs,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setVisible(false),
    });
  }
}
