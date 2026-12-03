import { LEVEL_COUNT, SHOP, createDefaultSave, getLevel, sanitizeSave } from '@alaa/shared';
import type { LevelKey, SaveData, Settings } from '@alaa/shared';

const STORAGE_KEY = 'alaa.save.v1';

/**
 * Progress + settings in localStorage (Phase 1). Every access is guarded: private mode,
 * blocked storage or a corrupt value fall back to defaults and the game keeps running.
 * Phase 2: the same SaveData shape is synced to the API when logged in.
 */
class SaveManagerImpl {
  private data: SaveData = createDefaultSave();
  private readonly listeners: (() => void)[] = [];

  constructor() {
    this.load();
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  get settings(): Readonly<Settings> {
    return this.data.settings;
  }

  /** Playable from level select: cleared up to it (or always-open, e.g. the final boss test), and not "Coming soon". */
  isUnlocked(level: number): boolean {
    if (level < 1 || level > LEVEL_COUNT) return false;
    const cfg = getLevel(level);
    if (cfg.locked) return false;
    return cfg.alwaysOpen || level <= this.data.unlockedLevel;
  }

  bestTime(level: number): number | undefined {
    return this.data.bestTimes[String(level) as LevelKey];
  }

  /**
   * Level finished in `seconds`: unlocks the next one and records a best time.
   * Returns true if it is a new best.
   */
  completeLevel(level: number, seconds: number): boolean {
    this.data.unlockedLevel = Math.max(this.data.unlockedLevel, Math.min(LEVEL_COUNT, level + 1));
    const key = String(level) as LevelKey;
    const prev = this.data.bestTimes[key];
    const isBest = prev === undefined || seconds < prev;
    if (isBest) this.data.bestTimes[key] = seconds;
    this.save();
    return isBest;
  }

  /** Shop: buy the next level of an item. Returns false when maxed or too expensive. */
  buy(id: string): boolean {
    const item = SHOP.find((i) => i.id === id);
    const level = this.data.upgrades[id] ?? 0;
    const price = item?.prices[level];
    if (price === undefined || this.data.totalCoins < price) return false;
    this.data.totalCoins -= price;
    this.data.upgrades[id] = level + 1;
    this.save();
    return true;
  }

  /** Unlock an achievement (kept once). */
  addAchievement(id: string): void {
    if (this.data.achievements.includes(id)) return;
    this.data.achievements.push(id);
    this.save();
  }

  hasAchievement(id: string): boolean {
    return this.data.achievements.includes(id);
  }

  /** End of a run (death or victory): bank the coins. */
  addCoins(coins: number): void {
    this.data.totalCoins += Math.max(0, Math.floor(coins));
    this.save();
  }

  updateSettings(patch: Partial<Settings>): void {
    this.data.settings = sanitizeSave({ ...this.data, settings: { ...this.data.settings, ...patch } }).settings;
    this.save();
  }

  /** Wipe progress (keeps settings). */
  resetProgress(): void {
    const settings = this.data.settings;
    this.data = createDefaultSave();
    this.data.settings = settings;
    this.save();
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      this.data = raw ? sanitizeSave(JSON.parse(raw)) : createDefaultSave();
    } catch {
      this.data = createDefaultSave();
    }
  }

  /** Called after every change (cloud save push). */
  onChange(fn: () => void): void {
    this.listeners.push(fn);
  }

  /** Replace everything (the merged cloud save after Google sign-in). */
  replace(data: SaveData): void {
    this.data = sanitizeSave(data);
    this.write();
  }

  private save(): void {
    this.data.updatedAt = Date.now();
    this.write();
    for (const fn of this.listeners) fn();
  }

  private write(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // storage unavailable (private mode / quota): keep playing with in-memory data
    }
  }
}

export const SaveManager = new SaveManagerImpl();
