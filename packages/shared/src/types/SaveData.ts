import type { Language } from '../config/story';
import { LEVEL_COUNT } from '../config/levels';

export type JoystickSize = 'small' | 'medium' | 'large';

export interface Settings {
  /** 0..1 */
  soundVolume: number;
  /** 0..1 */
  musicVolume: number;
  joystickSize: JoystickSize;
  /** Graphics quality: 'hd' = 1920x1080, 'standard' = 1280x720 (weaker phones). */
  graphics: 'hd' | 'standard';
  /** Story / dialogue language (default Arabic). */
  language: Language;
}

/**
 * Player progress. Phase 1 keeps it in localStorage; Phase 2 stores the same shape
 * in the Profile table when logged in.
 */
export interface SaveData {
  version: 2;
  /** Highest level that can be started (1..9). */
  unlockedLevel: number;
  /** Fastest clear per level, in seconds (level number as key). */
  bestTimes: Partial<Record<LevelKey, number>>;
  /** Coins collected over all runs (nothing to buy yet). */
  totalCoins: number;
  /** Last change, ms since 1970 (cloud save: the newer gold total wins). */
  updatedAt: number;
  /** Shop upgrades bought: item id → level (config/shop.ts). */
  upgrades: Record<string, number>;
  /** Achievement ids (e.g. 'follower_of_the_pharaoh', the level 11 secret ending). */
  achievements: string[];
  settings: Settings;
}

/** Level number as a string key ('1'..'9'). */
export type LevelKey = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | '11' | '12' | '13' | '14' | '15';
const LEVEL_KEYS: readonly LevelKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'];

export const DEFAULT_SETTINGS: Settings = { soundVolume: 0.8, musicVolume: 0.6, joystickSize: 'medium', graphics: 'hd', language: 'ar' };

export function createDefaultSave(): SaveData {
  return { version: 2, unlockedLevel: 1, bestTimes: {}, totalCoins: 0, achievements: [], upgrades: {}, updatedAt: 0, settings: { ...DEFAULT_SETTINGS } };
}

/** Repairs anything missing or out of range (old saves, hand-edited storage). */
export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Partial<SaveData>;
  const num = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

  // version 1 had 3 levels with a different layout: keep coins and settings, restart progress
  const sameLayout = (r as { version?: unknown }).version === 2;
  const bestTimes: SaveData['bestTimes'] = {};
  for (const key of sameLayout ? LEVEL_KEYS : []) {
    const t = r.bestTimes?.[key];
    if (typeof t === 'number' && Number.isFinite(t) && t > 0) bestTimes[key] = t;
  }
  const s = r.settings;
  const size = s?.joystickSize;
  return {
    version: 2,
    unlockedLevel: sameLayout ? Math.round(num(r.unlockedLevel, 1, LEVEL_COUNT, 1)) : 1,
    bestTimes,
    totalCoins: Math.floor(num(r.totalCoins, 0, Number.MAX_SAFE_INTEGER, 0)),
    updatedAt: Math.floor(num(r.updatedAt, 0, Number.MAX_SAFE_INTEGER, 0)),
    upgrades: Object.fromEntries(
      Object.entries(typeof r.upgrades === 'object' && r.upgrades !== null ? r.upgrades : {})
        .filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]))
        .map(([k, v]) => [k, Math.max(0, Math.min(10, Math.floor(v)))]),
    ),
    achievements: Array.isArray(r.achievements) ? r.achievements.filter((a): a is string => typeof a === 'string').slice(0, 50) : [],
    settings: {
      soundVolume: num(s?.soundVolume, 0, 1, DEFAULT_SETTINGS.soundVolume),
      musicVolume: num(s?.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
      joystickSize: size === 'small' || size === 'medium' || size === 'large' ? size : DEFAULT_SETTINGS.joystickSize,
      graphics: s?.graphics === 'standard' ? 'standard' : 'hd',
      language: s?.language === 'en' ? 'en' : 'ar',
    },
  };
}

/**
 * Cloud save + this device (Google sign-in): keep the most progress from both — the highest unlocked
 * level, the best time per level, every achievement, the highest level of each upgrade — and the gold
 * of the save changed last. Settings stay the device's own (`local`).
 */
export function mergeSaves(local: SaveData, cloud: SaveData): SaveData {
  const bestTimes: SaveData['bestTimes'] = { ...cloud.bestTimes };
  for (const [k, t] of Object.entries(local.bestTimes) as [LevelKey, number][]) {
    const c = bestTimes[k];
    if (c === undefined || t < c) bestTimes[k] = t;
  }
  const upgrades: Record<string, number> = { ...cloud.upgrades };
  for (const [k, v] of Object.entries(local.upgrades)) upgrades[k] = Math.max(v, upgrades[k] ?? 0);
  const newer = local.updatedAt >= cloud.updatedAt ? local : cloud;
  return {
    version: 2,
    unlockedLevel: Math.max(local.unlockedLevel, cloud.unlockedLevel),
    bestTimes,
    totalCoins: newer.totalCoins,
    achievements: [...new Set([...local.achievements, ...cloud.achievements])],
    upgrades,
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt),
    settings: local.settings,
  };
}
