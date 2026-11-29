import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, LEVELS, LEVEL_COUNT } from '@alaa/shared';
import type { LevelNumber } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';
import { LEVEL_TILESETS } from '../config/levelArt';
import { Theme } from '../config/theme';
import { SaveManager } from '../save/SaveManager';
import { TextButton } from '../ui/TextButton';
import { formatTime } from '../ui/format';
import { label } from '../ui/text';
import { SceneKeys } from './SceneKeys';
import type { GameSceneData } from './GameScene';

const CARD = { w: 128, h: 118, gap: 14, y: 128 } as const;
const DIFFICULTY_COLORS: Readonly<Record<LevelNumber, string>> = { 1: '#9be37b', 2: '#8fd3ff', 3: '#ff8a5c' };

/** Choose a level: unlocked ones can be started, locked ones show a lock. 1/2/3 keys, Esc = back. */
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.LevelSelect);
  }

  create(): void {
    label(this, GAME_WIDTH / 2, 28, 'SELECT LEVEL', { size: 16, color: Theme.accent, bold: true, stroke: true });
    this.add.image(GAME_WIDTH - 40, 14, TextureKeys.Coin).setScale(1.25);
    label(this, GAME_WIDTH - 24, 14, `${SaveManager.get().totalCoins}`, { size: 9, color: Theme.accent }).setOrigin(0, 0.5);

    const totalW = LEVEL_COUNT * CARD.w + (LEVEL_COUNT - 1) * CARD.gap;
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const x = GAME_WIDTH / 2 - totalW / 2 + (n - 1) * (CARD.w + CARD.gap) + CARD.w / 2;
      this.card(n as LevelNumber, x, CARD.y);
    }

    new TextButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 26, 'BACK', () => this.scene.start(SceneKeys.Menu), { width: 80 });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= LEVEL_COUNT && SaveManager.isUnlocked(n)) this.startLevel(n);
    });
  }

  private card(n: LevelNumber, x: number, y: number): void {
    const cfg = LEVELS[n];
    const unlocked = SaveManager.isUnlocked(n);
    const best = SaveManager.bestTime(n);

    const bg = this.add
      .rectangle(x, y, CARD.w, CARD.h, unlocked ? 0x221f2e : 0x15141b)
      .setStrokeStyle(1, unlocked ? 0xffd54a : 0x4a4858);
    // tile preview strip in the level's palette
    for (let i = 0; i < 6; i++) {
      this.add
        .image(x - 40 + i * 16, y - 34, LEVEL_TILESETS[n], i === 2 ? 4 : i % 2)
        .setAlpha(unlocked ? 1 : 0.3);
    }
    label(this, x, y - 12, `LEVEL ${n}`, { size: 8, color: Theme.textDim });
    label(this, x, y + 2, cfg.name, { size: 11, color: unlocked ? Theme.text : Theme.textDim, bold: true });
    label(this, x, y + 16, cfg.difficulty, { size: 9, color: unlocked ? DIFFICULTY_COLORS[n] : Theme.textDim });

    if (unlocked) {
      label(this, x, y + 34, best !== undefined ? `best ${formatTime(best)}` : 'not cleared yet', { size: 8, color: Theme.textDim });
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(0x2f2b40));
      bg.on('pointerout', () => bg.setFillStyle(0x221f2e));
      bg.on('pointerup', () => this.startLevel(n));
    } else {
      this.lockIcon(x, y + 36);
      label(this, x, y + 50, `clear level ${n - 1}`, { size: 7, color: Theme.textDim });
    }
  }

  private lockIcon(x: number, y: number): void {
    const g = this.add.graphics();
    g.lineStyle(2, 0x8a8798, 1).strokeCircle(x, y - 6, 4);
    g.fillStyle(0x8a8798, 1).fillRect(x - 6, y - 4, 12, 9);
    g.fillStyle(0x15141b, 1).fillRect(x - 1, y - 1, 2, 3);
  }

  private startLevel(n: number): void {
    const data: GameSceneData = { level: n, startLevel: n };
    this.scene.start(SceneKeys.Game, data);
  }
}
