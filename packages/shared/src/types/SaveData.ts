import { LEVEL_COUNT } from '../config/levels';

export type JoystickSize = 'small' | 'medium' | 'large';

export interface Settings {
  /** 0..1 */
  soundVolume: number;
  /** 0..1 */
  musicVolume: number;
  joystickSize: JoystickSize;
}

/**
 * Player progress. Phase 1 keeps it in localStorage; Phase 2 stores the same shape
 * in the Profile table when logged in.
 */
export interface SaveData {
  version: 1;
  /** Highest level that can be started (1..3). */
  unlockedLevel: number;
  /** Fastest clear per level, in seconds (level number as key). */
  bestTimes: Partial<Record<'1' | '2' | '3', number>>;
  /** Coins collected over all runs (nothing to buy yet). */
  totalCoins: number;
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { soundVolume: 0.8, musicVolume: 0.6, joystickSize: 'medium' };

export function createDefaultSave(): SaveData {
  return { version: 1, unlockedLevel: 1, bestTimes: {}, totalCoins: 0, settings: { ...DEFAULT_SETTINGS } };
}

/** Repairs anything missing or out of range (old saves, hand-edited storage). */
export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Partial<SaveData>;
  const num = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

  const bestTimes: SaveData['bestTimes'] = {};
  for (const key of ['1', '2', '3'] as const) {
    const t = r.bestTimes?.[key];
    if (typeof t === 'number' && Number.isFinite(t) && t > 0) bestTimes[key] = t;
  }
  const s = r.settings;
  const size = s?.joystickSize;
  return {
    version: 1,
    unlockedLevel: Math.round(num(r.unlockedLevel, 1, LEVEL_COUNT, 1)),
    bestTimes,
    totalCoins: Math.floor(num(r.totalCoins, 0, Number.MAX_SAFE_INTEGER, 0)),
    settings: {
      soundVolume: num(s?.soundVolume, 0, 1, DEFAULT_SETTINGS.soundVolume),
      musicVolume: num(s?.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
      joystickSize: size === 'small' || size === 'medium' || size === 'large' ? size : DEFAULT_SETTINGS.joystickSize,
    },
  };
}
