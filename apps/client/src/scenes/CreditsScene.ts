import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, STORY_UI, localize } from '@alaa/shared';
import type { Localized } from '@alaa/shared';
import { fitCamera } from '../config/display';
import { STORY_FONT, Theme } from '../config/theme';
import { SaveManager } from '../save/SaveManager';
import { SceneKeys } from './SceneKeys';

export interface CreditsSceneData {
  /** Big line first (the bad ending's text, or "TO BE CONTINUED..."). */
  title: Localized;
  /** Small line under it (an achievement). */
  subtitle?: Localized;
  onDone: () => void;
}

const RLE = '‫';
const PDF = '‬';

/**
 * Black screen: a title fades in, then the credits roll up. Tap / Space at the end to go on.
 * Used by the level 11 secret ending and after Amistab's death on level 15.
 */
export class CreditsScene extends Phaser.Scene {
  private cfg!: CreditsSceneData;
  private ready = false;

  constructor() {
    super(SceneKeys.Credits);
  }

  init(data: CreditsSceneData): void {
    this.cfg = data;
    this.ready = false;
  }

  create(): void {
    fitCamera(this);
    const lang = SaveManager.settings.language;
    const dir = (t: string): string => (lang === 'ar' ? `${RLE}${t}${PDF}` : t);
    const style = { fontFamily: STORY_FONT, color: Theme.text, align: 'center' as const };
    const bg = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 1).setOrigin(0).setAlpha(0).setInteractive();
    this.tweens.add({ targets: bg, alpha: 1, duration: 800 });

    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10, dir(localize(this.cfg.title, lang)), { ...style, fontSize: '16px', fontStyle: 'bold', color: Theme.accent, wordWrap: { width: GAME_WIDTH - 60 } })
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, delay: 800, duration: 1200 });
    if (this.cfg.subtitle) {
      const sub = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 18, dir(localize(this.cfg.subtitle, lang)), { ...style, fontSize: '9px', color: '#c89bff' }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: sub, alpha: 1, delay: 2000, duration: 800 });
    }

    // the credits roll after the title
    const lines = STORY_UI.credits[lang];
    const roll = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT + 20, lines.map(dir).join('\n'), { ...style, fontSize: '10px', lineSpacing: 10 })
      .setOrigin(0.5, 0);
    this.tweens.add({
      targets: title,
      y: GAME_HEIGHT / 2 - 90,
      delay: 3600,
      duration: 1400,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: roll,
      y: GAME_HEIGHT / 2 - 40,
      delay: 3800,
      duration: 4200,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.ready = true;
        this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 14, dir(lang === 'ar' ? 'اضغط للمتابعة' : 'tap to continue'), { ...style, fontSize: '7px', color: Theme.textDim }).setOrigin(0.5);
      },
    });
    const go = (): void => {
      if (!this.ready) return;
      this.ready = false;
      const done = this.cfg.onDone;
      this.scene.stop();
      done();
    };
    bg.on('pointerup', go);
    this.input.keyboard?.on('keydown-SPACE', go);
    this.input.keyboard?.on('keydown-ENTER', go);
  }
}
