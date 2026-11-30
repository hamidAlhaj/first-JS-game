import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, LEVEL_COUNT, getLevel } from '@alaa/shared';
import { AudioSystem } from '../audio/AudioSystem';
import { SoundKeys } from '../audio/soundBank';
import { Theme } from '../config/theme';
import { TextButton } from '../ui/TextButton';
import { formatTime } from '../ui/format';
import { label } from '../ui/text';
import { SceneKeys } from './SceneKeys';
import type { GameSceneData } from './GameScene';
import { fitCamera } from '../config/display';

export interface GameOverData {
  victory: boolean;
  /** Whole run, s. */
  timeSeconds: number;
  kills: number;
  coins: number;
  /** Level the run ended on. */
  levelReached: number;
  /** Level the run started from (Retry starts here again). */
  startLevel: number;
  /** Levels that got a new best time during this run. */
  newBests: number[];
}

const EMPTY_RESULT: GameOverData = {
  victory: false,
  timeSeconds: 0,
  kills: 0,
  coins: 0,
  levelReached: 1,
  startLevel: 1,
  newBests: [],
};

/** Game Over / Victory: time, kills, coins, then Retry or Menu. */
export class GameOverScene extends Phaser.Scene {
  private result: GameOverData = EMPTY_RESULT;

  constructor() {
    super(SceneKeys.GameOver);
  }

  init(data: Partial<GameOverData>): void {
    this.result = { ...EMPTY_RESULT, ...data };
  }

  create(): void {
    fitCamera(this);
    const cx = GAME_WIDTH / 2;
    const r = this.result;
    const level = getLevel(r.levelReached);
    AudioSystem.stopMusic();
    AudioSystem.play(r.victory ? SoundKeys.Victory : SoundKeys.GameOver);

    label(this, cx, 46, r.victory ? 'VICTORY' : 'GAME OVER', {
      size: 28,
      color: r.victory ? Theme.accent : Theme.danger,
      bold: true,
      stroke: true,
    });
    const won = level.number >= LEVEL_COUNT ? 'Gravemaw defeated!' : `${level.biome === 'forest' ? 'The Forest' : 'This biome'} is cleared! More levels coming soon.`;
    label(this, cx, 74, r.victory ? won : `Fell in Level ${level.number}: ${level.name}`, {
      size: 9,
      color: Theme.textDim,
    });

    const rows: readonly (readonly [string, string])[] = [
      ['time', formatTime(r.timeSeconds)],
      ['kills', `${r.kills}`],
      ['coins', `${r.coins}`],
    ];
    rows.forEach(([name, value], i) => {
      label(this, cx - 50, 102 + i * 16, name, { size: 11, color: Theme.textDim }).setOrigin(0, 0.5);
      label(this, cx + 50, 102 + i * 16, value, { size: 11 }).setOrigin(1, 0.5);
    });
    if (r.newBests.length > 0) {
      label(this, cx, 160, `New best time: Level ${r.newBests.join(', ')}`, { size: 9, color: Theme.accent });
    }

    const retry = (): void => {
      const data: GameSceneData = { level: r.startLevel, startLevel: r.startLevel };
      this.scene.start(SceneKeys.Game, data);
    };
    new TextButton(this, cx - 56, GAME_HEIGHT - 52, r.victory ? 'PLAY AGAIN' : 'RETRY', retry, { width: 96 });
    new TextButton(this, cx + 56, GAME_HEIGHT - 52, 'MENU', () => this.scene.start(SceneKeys.Menu), { width: 96 });
    this.input.keyboard?.once('keydown-ENTER', retry);
    this.input.keyboard?.once('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
  }
}
