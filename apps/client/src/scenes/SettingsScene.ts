import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import type { JoystickSize } from '@alaa/shared';
import { AudioSystem } from '../audio/AudioSystem';
import { SoundKeys } from '../audio/soundBank';
import { Theme } from '../config/theme';
import { SaveManager } from '../save/SaveManager';
import { TextButton } from '../ui/TextButton';
import { label } from '../ui/text';
import { SceneKeys } from './SceneKeys';
import { QUALITY_SIZES, fitCamera } from '../config/display';

const ROW_Y = [72, 102, 132] as const;
const VOLUME_STEP = 0.1;
const SIZES: readonly JoystickSize[] = ['small', 'medium', 'large'];

/** Sound / music volume, joystick size, reset progress. Saved immediately to localStorage. */
export class SettingsScene extends Phaser.Scene {
  private resetArmed = false;

  constructor() {
    super(SceneKeys.Settings);
  }

  create(): void {
    fitCamera(this);
    this.resetArmed = false;
    label(this, GAME_WIDTH / 2, 28, 'SETTINGS', { size: 16, color: Theme.accent, bold: true, stroke: true });

    this.volumeRow('Sound', ROW_Y[0], () => SaveManager.settings.soundVolume, (v) => {
      SaveManager.updateSettings({ soundVolume: v });
      AudioSystem.applySettings();
      AudioSystem.play(SoundKeys.Coin); // preview at the new volume
    });
    this.volumeRow('Music', ROW_Y[1], () => SaveManager.settings.musicVolume, (v) => {
      SaveManager.updateSettings({ musicVolume: v });
      AudioSystem.applySettings();
    });

    label(this, 150, ROW_Y[2], 'Joystick size', { size: 10 }).setOrigin(0, 0.5);
    const size = new TextButton(this, 318, ROW_Y[2], this.sizeText(), () => {
      const i = SIZES.indexOf(SaveManager.settings.joystickSize);
      SaveManager.updateSettings({ joystickSize: SIZES[(i + 1) % SIZES.length] ?? 'medium' });
      size.setText(this.sizeText());
    }, { width: 76, height: 18, fontSize: 9 });

    // graphics quality: needs a restart (the canvas size is fixed at start)
    label(this, 150, ROW_Y[2] + 26, 'Graphics', { size: 10 }).setOrigin(0, 0.5);
    const gfx = new TextButton(this, 318, ROW_Y[2] + 26, QUALITY_SIZES[SaveManager.settings.graphics].label, () => {
      const next = SaveManager.settings.graphics === 'hd' ? 'standard' : 'hd';
      SaveManager.updateSettings({ graphics: next });
      gfx.setText(QUALITY_SIZES[next].label);
      this.time.delayedCall(150, () => window.location.reload());
    }, { width: 96, height: 18, fontSize: 9 });

    // story language (dialogue); Arabic is the default
    const langName = (): string => (SaveManager.settings.language === 'ar' ? 'العربية' : 'English');
    label(this, 150, ROW_Y[2] + 52, 'Language / اللغة', { size: 10 }).setOrigin(0, 0.5);
    const lang = new TextButton(this, 318, ROW_Y[2] + 52, langName(), () => {
      SaveManager.updateSettings({ language: SaveManager.settings.language === 'ar' ? 'en' : 'ar' });
      lang.setText(langName());
    }, { width: 96, height: 18, fontSize: 9 });

    const reset = new TextButton(this, GAME_WIDTH / 2, 214, 'RESET PROGRESS', () => {
      if (!this.resetArmed) {
        this.resetArmed = true;
        reset.setText('TAP AGAIN TO CONFIRM');
        return;
      }
      SaveManager.resetProgress();
      this.resetArmed = false;
      reset.setText('PROGRESS RESET');
    }, { width: 150, height: 18, fontSize: 9 });

    new TextButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 26, 'BACK', () => this.scene.start(SceneKeys.Menu), { width: 80 });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
  }

  private volumeRow(name: string, y: number, get: () => number, set: (v: number) => void): void {
    label(this, 150, y, name, { size: 10 }).setOrigin(0, 0.5);
    const value = label(this, 318, y, '', { size: 10, color: Theme.accent });
    const refresh = (): void => {
      value.setText(`${Math.round(get() * 100)}%`);
    };
    const change = (d: number): void => {
      set(Math.round(Math.min(1, Math.max(0, get() + d)) * 10) / 10);
      refresh();
    };
    new TextButton(this, 276, y, '-', () => change(-VOLUME_STEP), { width: 20, height: 16 });
    new TextButton(this, 360, y, '+', () => change(VOLUME_STEP), { width: 20, height: 16 });
    refresh();
  }

  private sizeText(): string {
    return SaveManager.settings.joystickSize.toUpperCase();
  }
}
