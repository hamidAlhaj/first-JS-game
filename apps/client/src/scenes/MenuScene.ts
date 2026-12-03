import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import { AudioSystem } from '../audio/AudioSystem';
import { fitCamera } from '../config/display';
import { Theme } from '../config/theme';
import { PuppetRigView } from '../rig/PuppetRigView';
import { TextButton } from '../ui/TextButton';
import { label } from '../ui/text';
import { SceneKeys } from './SceneKeys';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';
import { SaveManager } from '../save/SaveManager';
import { Account } from '../platform/Account';

/** The Forest cast shown along the bottom of the menu (HD puppets, idling). */
const CAST: readonly { rig: string; size: number }[] = [
  { rig: 'grass_mound', size: 1 },
  { rig: 'sapling', size: 1 },
  { rig: 'wood_golem', size: 1 },
  { rig: 'banana_ape', size: 0.75 },
  { rig: 'ancient_tree', size: 0.85 },
  { rig: 'dirt_mound', size: 1 },
];

export class MenuScene extends Phaser.Scene {
  private puppets: PuppetRigView[] = [];

  constructor() {
    super(SceneKeys.Menu);
  }

  create(): void {
    fitCamera(this);
    const cx = GAME_WIDTH / 2;
    AudioSystem.playMusic('menu');
    this.puppets = [];
    this.drawBackdrop();

    label(this, cx, 46, 'ALAA', { size: 40, color: Theme.accent, bold: true, stroke: true });
    label(this, cx, 74, 'working title', { size: 10, color: Theme.textDim });

    const hero = new PuppetRigView(this, 'alaa').play('idle');
    hero.size = 2;
    hero.x = cx;
    hero.y = 158;
    hero.depth = 10;
    this.puppets.push(hero);

    new TextButton(this, cx, 182, 'PLAY', () => this.startGame(), { width: 110, height: 24, fontSize: 14 });
    new TextButton(this, cx - 58, 210, 'SHOP', () => this.scene.start(SceneKeys.Shop), { width: 54, height: 18, fontSize: 10 });
    new TextButton(this, cx + 30, 210, 'SETTINGS', () => this.scene.start(SceneKeys.Settings), { width: 80, height: 18, fontSize: 10 });
    this.accountButton();
    // the gold kept from every run (never lost), spent in the shop
    this.add.image(GAME_WIDTH - 46, 16, TextureKeys.Coin).setScale(1.5 * textureDisplayScale(TextureKeys.Coin));
    label(this, GAME_WIDTH - 36, 16, `${SaveManager.get().totalCoins}`, { size: 11, color: Theme.accent, bold: true }).setOrigin(0, 0.5);

    const spacing = 70;
    const startX = cx - ((CAST.length - 1) * spacing) / 2;
    CAST.forEach((c, i) => {
      const p = new PuppetRigView(this, c.rig).play('idle', { speed: 0.8 + (i % 3) * 0.15 });
      p.size = c.size;
      p.x = startX + i * spacing;
      p.y = GAME_HEIGHT - 6;
      p.facing = i < CAST.length / 2 ? 1 : -1;
      p.depth = 5 + i * 0.1;
      p.alpha = 0.9;
      this.puppets.push(p);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const p of this.puppets) p.destroy();
      this.puppets = [];
    });
    this.input.keyboard?.once('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());
  }

  override update(_time: number, delta: number): void {
    for (const p of this.puppets) {
      p.update(delta / 1000);
      p.render();
    }
  }

  /** Soft forest backdrop: dark gradient and a grassy strip. */
  private drawBackdrop(): void {
    const g = this.add.graphics().setDepth(-10);
    g.fillGradientStyle(0x0d1a12, 0x0d1a12, 0x1c3320, 0x1c3320, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x2f5a26, 1).fillEllipse(GAME_WIDTH / 2, GAME_HEIGHT + 10, GAME_WIDTH * 1.3, 70);
    g.fillStyle(0x3d6e30, 1).fillEllipse(GAME_WIDTH / 2, GAME_HEIGHT + 20, GAME_WIDTH * 1.1, 60);
  }

  /** Google sign-in (cloud save) — top-left. */
  private accountButton(): void {
    const text = (): string => (Account.signedIn ? `${Account.name ?? 'Google'} ✓  (sign out)` : 'Sign in with Google');
    const btn = new TextButton(this, 70, 16, text(), () => {
      if (Account.signedIn) {
        void Account.signOut().then(() => btn.setText(text()));
        return;
      }
      btn.setText('...');
      Account.signIn()
        .then(() => this.scene.restart())
        .catch((e: unknown) => {
          btn.setText(text());
          const msg = this.add.text(8, 30, e instanceof Error ? e.message : 'sign-in failed', { fontFamily: Theme.fontFamily, fontSize: '7px', color: '#ff8a8a' });
          this.time.delayedCall(3500, () => msg.destroy());
        });
    }, { width: 128, height: 16, fontSize: 8 });
  }

  /** Play → level select (levels unlock as you clear them). */
  private startGame(): void {
    this.scene.start(SceneKeys.LevelSelect);
  }
}
