import Phaser from 'phaser';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './display';
import { Theme } from './theme';
import { BootScene } from '../scenes/BootScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { MenuScene } from '../scenes/MenuScene';
import { GameScene } from '../scenes/GameScene';
import { UIScene } from '../scenes/UIScene';
import { GameOverScene } from '../scenes/GameOverScene';
import { LevelSelectScene } from '../scenes/LevelSelectScene';
import { PauseScene } from '../scenes/PauseScene';
import { DialogueScene } from '../scenes/DialogueScene';
import { CreditsScene } from '../scenes/CreditsScene';
import { ShopScene } from '../scenes/ShopScene';
import { SettingsScene } from '../scenes/SettingsScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  // HD: 1920×1080 (or 1280×720); game logic stays in 480×270 units, cameras zoom (config/display.ts)
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  backgroundColor: Theme.background,
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 3, // joystick + attack + skill at once on touch screens
  },
  scene: [BootScene, PreloadScene, MenuScene, LevelSelectScene, SettingsScene, GameScene, UIScene, PauseScene, DialogueScene, CreditsScene, ShopScene, GameOverScene],
};
