import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import { Theme } from '../config/theme';
import { TextButton } from '../ui/TextButton';
import { label } from '../ui/text';
import { SceneKeys } from './SceneKeys';
import { fitCamera } from '../config/display';

/** What the pause menu asks the game to do. */
export interface PauseSceneData {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

/** Overlay on top of the paused game: Resume / Restart / Quit. Esc or P resumes. */
export class PauseScene extends Phaser.Scene {
  private actions!: PauseSceneData;

  constructor() {
    super(SceneKeys.Pause);
  }

  init(data: PauseSceneData): void {
    this.actions = data;
  }

  create(): void {
    fitCamera(this);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05040a, 0.85).setOrigin(0, 0).setInteractive(); // blocks clicks below
    label(this, GAME_WIDTH / 2, 92, 'PAUSED', { size: 20, color: Theme.accent, bold: true, stroke: true });
    new TextButton(this, GAME_WIDTH / 2, 132, 'RESUME', () => this.actions.onResume(), { width: 110, height: 22 });
    new TextButton(this, GAME_WIDTH / 2, 160, 'RESTART', () => this.actions.onRestart(), { width: 110, height: 22 });
    new TextButton(this, GAME_WIDTH / 2, 188, 'QUIT', () => this.actions.onQuit(), { width: 110, height: 22 });
    label(this, GAME_WIDTH / 2, 218, 'Restart starts a new run from the same level', { size: 7, color: Theme.textDim });

    this.input.keyboard?.on('keydown-ESC', () => this.actions.onResume());
    this.input.keyboard?.on('keydown-P', () => this.actions.onResume());
  }
}
