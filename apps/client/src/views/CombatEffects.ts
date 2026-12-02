import type Phaser from 'phaser';
import { BOSS_FX, DEG_TO_RAD, RENDER } from '@alaa/shared';
import type { CombatEvent, PickupKind } from '@alaa/shared';

const SLASH_COLOR = 0xf2f4ff;
const MUZZLE_COLOR = 0xfff6a8;
const SPARK_COLOR = 0xffffff;
const CUT_COLOR = 0xffd54a;
const DAMAGE_COLOR = '#ffffff';
const PLAYER_DAMAGE_COLOR = '#ff5a5a';
const SHIELD_DAMAGE_COLOR = '#c8d0dc';
const BLOCK_COLOR = '#9aa3ad';
const LASER_CORE = 0xffffff;
const LASER_GLOW = 0xff2e2e;
const LASER_POOL = 4;
const PICKUP_COLORS: Readonly<Record<PickupKind, number>> = { ammo: 0xf0a830, coin: 0xffd54a, potion: 0xff6b6b, armor: 0xc8d0dc };

/** What the death pop needs to know about the enemy that just died. */
export interface DeathSnapshot {
  key: string;
  scale: number;
  x: number;
  y: number;
  flipX: boolean;
  elite: boolean;
}

/**
 * Short-lived visual effects driven by CombatEvents: muzzle flash, sword arc,
 * sparks, damage numbers. Everything is pooled.
 */
export class CombatEffects {
  private readonly numbers: Phaser.GameObjects.Text[] = [];
  private readonly sparks: Phaser.GameObjects.Arc[] = [];
  private readonly slash: Phaser.GameObjects.Graphics;
  private readonly muzzle: Phaser.GameObjects.Arc;
  private readonly lasers: Phaser.GameObjects.Graphics[] = [];
  private nextLaser = 0;
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private nextNumber = 0;
  private nextSpark = 0;
  private nextGhost = 0;
  private readonly dustRings: Phaser.GameObjects.Ellipse[] = [];
  private nextDust = 0;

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
    for (let i = 0; i < LASER_POOL; i++) this.lasers.push(scene.add.graphics().setDepth(9_600).setVisible(false));
    for (let i = 0; i < RENDER.deathPool; i++) {
      this.ghosts.push(scene.add.image(0, 0, '__WHITE').setOrigin(0.5, 1).setDepth(9_000).setVisible(false));
    }
  }

  /** Big boss explosion: white flash core, crimson shock rings, a storm of sparks. */
  explosion(x: number, y: number, radius: number = BOSS_FX.explosionRadius): void {
    const R = radius;
    const core = this.scene.add.circle(x, y, 10, 0xffffff, 1).setDepth(9_800).setBlendMode('ADD');
    this.scene.tweens.add({ targets: core, scale: R / 6, alpha: 0, duration: BOSS_FX.explosionMs * 0.6, onComplete: () => core.destroy() });
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add.circle(x, y, 8, 0x000000, 0).setStrokeStyle(3, i === 1 ? 0xffd54a : BOSS_FX.glowColor, 1).setDepth(9_800);
      this.scene.tweens.add({
        targets: ring,
        scale: (R / 8) * (1 + i * 0.35),
        alpha: 0,
        delay: i * 120,
        duration: BOSS_FX.explosionMs,
        onComplete: () => ring.destroy(),
      });
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const d = 20 + (i % 3) * 14;
      this.spark(x, y, i % 2 ? 0xffd54a : 0xff3b3b, 3, Math.cos(a) * d, Math.sin(a) * d);
    }
  }

  /** Chain Slam impact: dust ring on the floor (pooled). */
  slamDust(x: number, y: number, radius: number): void {
    if (this.dustRings.length === 0) {
      for (let i = 0; i < 3; i++) {
        this.dustRings.push(this.scene.add.ellipse(0, 0, 2, 1, 0x000000, 0).setStrokeStyle(2, 0xd9c7b0, 0.9).setVisible(false));
      }
    }
    const ring = this.dustRings[this.nextDust];
    this.nextDust = (this.nextDust + 1) % this.dustRings.length;
    if (!ring) return;
    this.scene.tweens.killTweensOf(ring);
    ring.setPosition(x, y).setSize(radius * 2, radius).setDisplaySize(radius * 2, radius).setScale(1).setAlpha(1).setDepth(y + 1).setVisible(true);
    this.scene.tweens.add({ targets: ring, scale: 1.6, alpha: 0, duration: 280, onComplete: () => ring.setVisible(false) });
  }

  /** Death pop: the sprite flashes white, swells and fades, with a burst of particles. */
  deathPop(d: DeathSnapshot): void {
    const g = this.ghosts[this.nextGhost];
    this.nextGhost = (this.nextGhost + 1) % this.ghosts.length;
    if (g) {
      this.scene.tweens.killTweensOf(g);
      g.setTexture(d.key).setPosition(d.x, d.y).setFlipX(d.flipX).setScale(d.scale).setAlpha(1).setVisible(true);
      g.setTintFill(0xffffff);
      this.scene.tweens.add({
        targets: g,
        scaleX: d.scale * RENDER.deathPopScale,
        scaleY: d.scale * RENDER.deathPopScale * 0.7,
        alpha: 0,
        duration: RENDER.deathPopMs,
        ease: 'Quad.easeOut',
        onComplete: () => g.setVisible(false),
      });
    }
    const midY = d.y - 6;
    for (let i = 0; i < RENDER.deathParticles; i++) {
      const a = (i / RENDER.deathParticles) * Math.PI * 2;
      this.spark(d.x, midY, d.elite ? 0xff9c9c : 0xffffff, 2, Math.cos(a) * 12, Math.sin(a) * 12);
    }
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
      case 'armorBlock':
        this.spark(e.x, e.y - RENDER.bulletLift, 0xdfe6ee, 3);
        this.damageNumber(e.x, e.y - 14, '0', BLOCK_COLOR);
        break;
      case 'laser':
        this.laserBeam(e.x, e.y, e.x2, e.y2);
        break;
      case 'pickup':
        this.spark(e.x, e.y - 3, PICKUP_COLORS[e.kind], 3);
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
      case 'immune':
        // Amistab's golden armor: hits do nothing
        this.spark(e.x, e.y - 10, 0xffe07a, 5);
        this.damageNumber(e.x, e.y - 22, 'IMMUNE', '#ffd54a');
        break;
      case 'reflect':
        this.spark(e.x, e.y - RENDER.bulletLift, 0xffe07a, 5);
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

  private spark(x: number, y: number, color: number, radius: number, driftX = 0, driftY = 0): void {
    const s = this.sparks[this.nextSpark];
    this.nextSpark = (this.nextSpark + 1) % this.sparks.length;
    if (!s) return;
    this.scene.tweens.killTweensOf(s);
    s.setPosition(x, y).setFillStyle(color).setRadius(radius).setScale(1).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: s,
      x: x + driftX,
      y: y + driftY,
      scale: 0.1,
      alpha: 0,
      duration: RENDER.sparkMs + (driftX || driftY ? 120 : 0),
      onComplete: () => s.setVisible(false),
    });
  }

  private laserBeam(x: number, y: number, x2: number, y2: number): void {
    const g = this.lasers[this.nextLaser];
    this.nextLaser = (this.nextLaser + 1) % this.lasers.length;
    if (!g) return;
    this.scene.tweens.killTweensOf(g);
    g.clear().setAlpha(1).setVisible(true);
    g.lineStyle(4, LASER_GLOW, 0.7).lineBetween(x, y, x2, y2);
    g.lineStyle(1, LASER_CORE, 1).lineBetween(x, y, x2, y2);
    g.fillStyle(LASER_CORE, 1).fillCircle(x2, y2, 2.5);
    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: RENDER.laserMs,
      onComplete: () => g.setVisible(false),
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
