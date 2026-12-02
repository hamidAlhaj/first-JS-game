export const SceneKeys = {
  Boot: 'BootScene',
  Preload: 'PreloadScene',
  Menu: 'MenuScene',
  LevelSelect: 'LevelSelectScene',
  Settings: 'SettingsScene',
  Pause: 'PauseScene',
  Game: 'GameScene',
  UI: 'UIScene',
  GameOver: 'GameOverScene',
  Dialogue: 'DialogueScene',
  Credits: 'CreditsScene',
} as const;

export type SceneKey = (typeof SceneKeys)[keyof typeof SceneKeys];
