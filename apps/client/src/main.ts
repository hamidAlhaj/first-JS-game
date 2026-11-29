import './phaserGlobal'; // must stay first: plugins below need the global
import Phaser from 'phaser';
import { gameConfig } from './config/gameConfig';
import { setupNativeApp } from './platform/nativeApp';

const game = new Phaser.Game(gameConfig);
setupNativeApp(game);

// Handy for debugging and automated browser checks (dev builds only).
declare global {
  interface Window {
    __ALAA_GAME__?: Phaser.Game;
  }
}
if (import.meta.env.DEV) {
  window.__ALAA_GAME__ = game;
}
