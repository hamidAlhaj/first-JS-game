import type Phaser from 'phaser';
import { HUD } from '@alaa/shared';
import type { PlayerState } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';
import { weaponTexture } from '../assets/entityTextures';
import { Theme } from '../config/theme';
import { CooldownRadial } from './CooldownRadial';

interface BarStyle {
  fill: number;
  back: number;
  icon: string;
}

const BARS: readonly BarStyle[] = [
  { fill: 0xe63946, back: 0x4a1a1f, icon: '♥' }, // health
  { fill: 0xb8c2cc, back: 0x33383e, icon: '◆' }, // shield
  { fill: 0xf0a830, back: 0x4a3410, icon: '▮' }, // ammo (guns spend it, the sword does not)
];

const ICON_W = 9;
const PANEL_PAD = 3;

/**
 * Top-left: health / armor / ammo bars with numbers. Top-right: coins.
 * Bottom-right (desktop only): current weapon slot. Redraws only when values change.
 */
export class Hud {
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly barTexts: Phaser.GameObjects.Text[] = [];
  private readonly coinText: Phaser.GameObjects.Text;
  private readonly weaponIcon: Phaser.GameObjects.Image | null = null;
  private readonly weaponHint: Phaser.GameObjects.Text | null = null;
  private readonly skillRadial: CooldownRadial | null = null;
  private lastKey = '';

  constructor(scene: Phaser.Scene, showWeaponSlot: boolean, coinY: number = HUD.coinY) {
    const rowH = HUD.barHeight + HUD.barGap;
    const panelW = ICON_W + HUD.barWidth + PANEL_PAD * 2;
    const panelH = rowH * BARS.length - HUD.barGap + PANEL_PAD * 2;
    scene.add
      .rectangle(HUD.x - PANEL_PAD, HUD.y - PANEL_PAD, panelW, panelH, 0x000000, 0.45)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xffffff, 0.15);
    this.bars = scene.add.graphics();

    BARS.forEach((bar, i) => {
      const y = HUD.y + i * rowH;
      scene.add
        .text(HUD.x, y + HUD.barHeight / 2, bar.icon, { fontFamily: Theme.fontFamily, fontSize: '8px', color: '#ffffff' })
        .setOrigin(0, 0.5)
        .setResolution(4);
      this.barTexts.push(
        scene.add
          .text(HUD.x + ICON_W + HUD.barWidth / 2, y + HUD.barHeight / 2, '', {
            fontFamily: Theme.fontFamily,
            fontSize: '7px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2,
          })
          .setOrigin(0.5, 0.5)
          .setResolution(4),
      );
    });

    scene.add.image(HUD.coinX - 2, coinY, TextureKeys.Coin).setOrigin(1, 0.5).setScale(1.25 * textureDisplayScale(TextureKeys.Coin));
    this.coinText = scene.add
      .text(HUD.coinX - 15, coinY, '0', {
        fontFamily: Theme.fontFamily,
        fontSize: '10px',
        color: Theme.accent,
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(1, 0.5)
      .setResolution(4);

    if (showWeaponSlot) {
      const s = HUD.weaponSlotSize;
      scene.add
        .rectangle(HUD.weaponSlotX, HUD.weaponSlotY, s, s, 0x000000, 0.45)
        .setStrokeStyle(1, 0xffffff, 0.3);
      this.weaponIcon = scene.add.image(HUD.weaponSlotX, HUD.weaponSlotY - 2, TextureKeys.OldPistol);
      this.weaponHint = scene.add
        .text(HUD.weaponSlotX + s / 2 - 2, HUD.weaponSlotY + s / 2 - 1, 'Q', {
          fontFamily: Theme.fontFamily,
          fontSize: '7px',
          color: Theme.textDim,
        })
        .setOrigin(1, 1)
        .setResolution(4);

      // skill slot (left of the weapon slot) with radial cooldown
      const sx = HUD.weaponSlotX - s - 4;
      scene.add.rectangle(sx, HUD.weaponSlotY, s, s, 0x000000, 0.45).setStrokeStyle(1, 0xffd54a, 0.5);
      scene.add.image(sx, HUD.weaponSlotY - 1, TextureKeys.IconSkill).setScale(0.75 * textureDisplayScale(TextureKeys.IconSkill));
      this.skillRadial = new CooldownRadial(scene, sx, HUD.weaponSlotY - 1, s / 2 - 3);
      scene.add
        .text(sx + s / 2 - 2, HUD.weaponSlotY + s / 2 - 1, 'SPC', { fontFamily: Theme.fontFamily, fontSize: '6px', color: Theme.textDim })
        .setOrigin(1, 1)
        .setResolution(4);
    }
  }

  /** Desktop skill slot cooldown: `left` = 0 ready … 1 just used. */
  setSkillCooldown(left: number): void {
    this.skillRadial?.set(left);
  }

  update(player: PlayerState | undefined): void {
    if (!player) return;
    const weaponId = player.weapons[player.activeSlot] ?? '';
    const key = `${player.hp}/${player.maxHp}|${player.shield}/${player.maxShield}|${player.ammo}/${player.maxAmmo}|${player.coins}|${weaponId}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const values: readonly (readonly [number, number])[] = [
      [player.hp, player.maxHp],
      [player.shield, player.maxShield],
      [player.ammo, player.maxAmmo],
    ];
    const rowH = HUD.barHeight + HUD.barGap;
    this.bars.clear();
    values.forEach(([value, max], i) => {
      const style = BARS[i];
      if (!style) return;
      const x = HUD.x + ICON_W;
      const y = HUD.y + i * rowH;
      const w = max > 0 ? Math.round((HUD.barWidth * Math.max(0, value)) / max) : 0;
      this.bars.fillStyle(style.back, 1).fillRect(x, y, HUD.barWidth, HUD.barHeight);
      this.bars.fillStyle(style.fill, 1).fillRect(x, y, w, HUD.barHeight);
      this.bars.fillStyle(0xffffff, 0.25).fillRect(x, y, w, 1);
      this.barTexts[i]?.setText(`${Math.floor(value)}/${max}`);
    });

    this.coinText.setText(`${player.coins}`);
    if (this.weaponIcon) {
      this.weaponIcon.setTexture(weaponTexture(weaponId));
      const ds = textureDisplayScale(this.weaponIcon.texture.key);
      this.weaponIcon.setScale(this.weaponIcon.width * ds > 16 ? ds : ds * 1.5);
    }
    this.weaponHint?.setVisible(true);
  }

  /** Current weapon texture for the touch swap button. */
  static weaponIconFor(player: PlayerState): string {
    return weaponTexture(player.weapons[player.activeSlot]);
  }
}
