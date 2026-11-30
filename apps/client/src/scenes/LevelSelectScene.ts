import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, LEVELS, LEVEL_COUNT } from '@alaa/shared';
import type { LevelNumber } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';
import { BIOME_COLORS, levelTileset } from '../config/levelArt';
import { Theme } from '../config/theme';
import { SaveManager } from '../save/SaveManager';
import { TextButton } from '../ui/TextButton';
import { formatTime } from '../ui/format';
import { label } from '../ui/text';
import { SceneKeys } from './SceneKeys';
import type { GameSceneData } from './GameScene';
import { fitCamera } from '../config/display';

/** 3×3 grid: one column per biome (Forest 1–3, Ice 4–6, Lava 7–9). */
const CARD = { w: 140, h: 52, gapX: 10, gapY: 6, top: 52 } as const;

/** Choose a level: unlocked ones can be started, locked ones show a lock. 1–9 keys, Esc = back. */
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.LevelSelect);
  }

  create(): void {
    fitCamera(this);
    label(this, GAME_WIDTH / 2, 28, 'SELECT LEVEL', { size: 16, color: Theme.accent, bold: true, stroke: true });
    this.add.image(GAME_WIDTH - 40, 14, TextureKeys.Coin).setScale(1.25 * textureDisplayScale(TextureKeys.Coin));
    label(this, GAME_WIDTH - 24, 14, `${SaveManager.get().totalCoins}`, { size: 9, color: Theme.accent }).setOrigin(0, 0.5);

    const totalW = 3 * CARD.w + 2 * CARD.gapX;
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const col = Math.floor((n - 1) / 3);
      const row = (n - 1) % 3;
      const x = GAME_WIDTH / 2 - totalW / 2 + col * (CARD.w + CARD.gapX) + CARD.w / 2;
      const y = CARD.top + row * (CARD.h + CARD.gapY) + CARD.h / 2;
      this.card(n as LevelNumber, x, y);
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
    const color = BIOME_COLORS[cfg.biome];
    const isBoss = cfg.end === 'boss';
    const left = x - CARD.w / 2;

    const bg = this.add
      .rectangle(x, y, CARD.w, CARD.h, unlocked ? 0x221f2e : 0x15141b)
      .setStrokeStyle(1, unlocked ? (isBoss ? 0xff5a5a : 0xffd54a) : 0x4a4858);
    // tile preview in the biome's palette
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        this.add
          .image(left + 12 + i * 16, y - 8 + j * 16, levelTileset(n), i + j === 1 ? 4 : (i + j) % 2)
          .setScale(textureDisplayScale(levelTileset(n)))
          .setAlpha(unlocked ? 1 : 0.3);
      }
    }
    const tx = left + 40;
    label(this, tx, y - 15, `LEVEL ${n}${isBoss ? '  ★ BOSS' : ''}`, { size: 7, color: isBoss ? '#ff8a8a' : Theme.textDim }).setOrigin(0, 0.5);
    label(this, tx, y - 3, cfg.name, { size: 9, color: unlocked ? Theme.text : Theme.textDim, bold: true }).setOrigin(0, 0.5);
    label(this, tx, y + 9, cfg.difficulty, { size: 7, color: unlocked ? color : Theme.textDim }).setOrigin(0, 0.5);

    if (unlocked) {
      label(this, tx, y + 19, best !== undefined ? `best ${formatTime(best)}` : 'not cleared yet', { size: 6, color: Theme.textDim }).setOrigin(0, 0.5);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(0x2f2b40));
      bg.on('pointerout', () => bg.setFillStyle(0x221f2e));
      bg.on('pointerup', () => this.startLevel(n));
    } else if (cfg.locked) {
      // biome without monsters from our artist yet
      label(this, tx, y + 19, 'Coming soon', { size: 7, color: '#c89bff', bold: true }).setOrigin(0, 0.5);
      this.lockIcon(x + CARD.w / 2 - 14, y + 4);
    } else {
      this.lockIcon(x + CARD.w / 2 - 14, y + 4);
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
