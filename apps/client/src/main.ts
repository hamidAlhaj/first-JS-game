import './phaserGlobal'; // must stay first: plugins below need the global
import '@fontsource/cairo/600.css'; // bundled Arabic font (offline)
import '@fontsource/cairo/700.css';
import Phaser from 'phaser';
import { RENDER_SCALE } from './config/display';
import { gameConfig } from './config/gameConfig';
import { setupNativeApp } from './platform/nativeApp';

// HD: every Text is rendered at the screen's resolution (UI layouts are in 480×270 units, zoomed ×4)
const factoryText = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function (this: Phaser.GameObjects.GameObjectFactory, ...args: Parameters<typeof factoryText>) {
  return factoryText.apply(this, args).setResolution(Math.ceil(RENDER_SCALE));
};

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
