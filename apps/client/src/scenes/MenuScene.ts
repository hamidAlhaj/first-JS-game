import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';
import { AudioSystem } from '../audio/AudioSystem';
import { Theme } from '../config/theme';
import { TextButton } from '../ui/TextButton';
import { SceneKeys } from './SceneKeys';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Menu);
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    AudioSystem.playMusic('menu');

    this.add
      .text(cx, 50, 'ALAA', {
        fontFamily: Theme.fontFamily,
        fontSize: '40px',
        color: Theme.accent,
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(4);
    this.add
      .text(cx, 80, 'working title', { fontFamily: Theme.fontFamily, fontSize: '10px', color: Theme.textDim })
      .setOrigin(0.5)
      .setResolution(4);

    const hero = this.add.image(cx, 128, TextureKeys.Alaa).setScale(2);
    this.tweens.add({ targets: hero, y: 124, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    new TextButton(this, cx, 172, 'PLAY', () => this.startGame(), { width: 110, height: 24, fontSize: 14 });
    new TextButton(this, cx, 200, 'SETTINGS', () => this.scene.start(SceneKeys.Settings), { width: 110, height: 18, fontSize: 10 });

    this.addCastLineup();

    this.input.keyboard?.once('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());
  }

  /** Decorative row of placeholder enemies along the bottom. */
  private addCastLineup(): void {
    const keys = [
      TextureKeys.MossSlime,
      TextureKeys.CaveBat,
      TextureKeys.BoneArcher,
      TextureKeys.ShieldBeetle,
      TextureKeys.Gravemaw,
      TextureKeys.EmberWisp,
      TextureKeys.RustDrone,
      TextureKeys.PyreFiend,
      TextureKeys.Chest,
    ];
    const spacing = 44;
    const startX = GAME_WIDTH / 2 - ((keys.length - 1) * spacing) / 2;
    keys.forEach((key, i) => {
      // displayScale: art drawn at 2× (boss, Pyre Fiend) shows at game size
      this.add.image(startX + i * spacing, GAME_HEIGHT - 12, key, 0).setOrigin(0.5, 1).setScale(textureDisplayScale(key)).setAlpha(0.85);
    });
  }

  /** Play → level select (levels unlock as you clear them). */
  private startGame(): void {
    this.scene.start(SceneKeys.LevelSelect);
  }
}
