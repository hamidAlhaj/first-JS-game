import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import { Theme } from '../config/theme';
import { TextButton } from '../ui/TextButton';
import { SceneKeys } from './SceneKeys';

export interface GameOverData {
  victory: boolean;
  timeSeconds: number;
  kills: number;
  coins: number;
}

const EMPTY_RESULT: GameOverData = { victory: false, timeSeconds: 0, kills: 0, coins: 0 };

/** Game Over / Victory results screen. */
export class GameOverScene extends Phaser.Scene {
  private result: GameOverData = EMPTY_RESULT;

  constructor() {
    super(SceneKeys.GameOver);
  }

  init(data: Partial<GameOverData>): void {
    this.result = { ...EMPTY_RESULT, ...data };
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const { victory, timeSeconds, kills, coins } = this.result;

    this.add
      .text(cx, 70, victory ? 'VICTORY' : 'GAME OVER', {
        fontFamily: Theme.fontFamily,
        fontSize: '28px',
        color: victory ? Theme.accent : Theme.danger,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setResolution(4);

    const mins = Math.floor(timeSeconds / 60);
    const secs = Math.floor(timeSeconds % 60)
      .toString()
      .padStart(2, '0');
    this.add
      .text(cx, 125, `time   ${mins}:${secs}\nkills  ${kills}\ncoins  ${coins}`, {
        fontFamily: Theme.fontFamily,
        fontSize: '12px',
        color: Theme.text,
      })
      .setOrigin(0.5)
      .setResolution(4);

    new TextButton(this, cx, GAME_HEIGHT - 60, 'MENU', () => this.scene.start(SceneKeys.Menu));
  }
}
