import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type Phaser from 'phaser';
import { GameEvents } from '../config/gameEvents';
import { SceneKeys } from '../scenes/SceneKeys';

/**
 * Android (Capacitor) integration. Does nothing in a normal browser.
 *  - Back button: in a run → pause / resume; on other screens → main menu; on the main menu → exit.
 *  - App sent to the background → the run pauses (the game also pauses on window blur).
 */
export function setupNativeApp(game: Phaser.Game): void {
  if (!Capacitor.isNativePlatform()) return;

  void App.addListener('backButton', () => {
    const scenes = game.scene;
    if (scenes.isActive(SceneKeys.Pause)) {
      // same as pressing Resume
      scenes.getScene(SceneKeys.Pause).input.keyboard?.emit('keydown-ESC');
      return;
    }
    if (scenes.isActive(SceneKeys.Game)) {
      game.events.emit(GameEvents.PauseRequest);
      return;
    }
    if (scenes.isActive(SceneKeys.Menu)) {
      void App.exitApp();
      return;
    }
    for (const s of scenes.getScenes(true)) scenes.stop(s.scene.key);
    scenes.start(SceneKeys.Menu);
  });

  void App.addListener('pause', () => {
    if (game.scene.isActive(SceneKeys.Game)) game.events.emit(GameEvents.PauseRequest);
  });
}
