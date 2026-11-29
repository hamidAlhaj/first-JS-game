/** Names of game-wide events between GameScene (logic/world) and UIScene (HUD). */
export const GameEvents = {
  /** (message: string) short debug message */
  DebugToast: 'debug-toast',
  /** (title: string, subtitle?: string, color?: string) centre banner */
  Banner: 'banner',
  /** () the HUD's pause button was pressed */
  PauseRequest: 'pause-request',
} as const;
