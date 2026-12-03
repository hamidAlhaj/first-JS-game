import type { PlayerState } from '../types/PlayerState';
import type { Localized } from './story';
import { SCATTER_GUN } from './weapons';

/**
 * Main-menu shop: gold collected in runs (kept forever, also when you die) buys permanent upgrades.
 * `prices[i]` = price of level i+1; an item is maxed when every price is bought.
 */
export interface ShopItem {
  readonly id: string;
  readonly name: Localized;
  readonly prices: readonly number[];
}

export const SHOP: readonly ShopItem[] = [
  { id: 'max_health', name: { ar: 'صحة قصوى +100', en: 'Max health +100' }, prices: [60, 120, 220, 350, 500] },
  { id: 'max_armor', name: { ar: 'درع أقصى +100', en: 'Max armor +100' }, prices: [60, 120, 220, 350, 500] },
  { id: 'max_ammo', name: { ar: 'ذخيرة قصوى +50', en: 'Max ammo +50' }, prices: [40, 90, 160, 250] },
  { id: SCATTER_GUN.id, name: { ar: 'سلاح ثالث: البندقية المبعثرة', en: 'Third weapon: Scatter Gun' }, prices: [400] },
];

/** What one level of each upgrade adds. */
export const SHOP_STEP = { max_health: 100, max_armor: 100, max_ammo: 50 } as const;

/** Applies the bought upgrades (levels by item id) to a new player: bigger maxima, full bars, extra weapon. */
export function applyUpgrades(p: PlayerState, levels: Readonly<Record<string, number>>): void {
  p.maxHp += (levels.max_health ?? 0) * SHOP_STEP.max_health;
  p.maxShield += (levels.max_armor ?? 0) * SHOP_STEP.max_armor;
  p.maxAmmo += (levels.max_ammo ?? 0) * SHOP_STEP.max_ammo;
  p.hp = p.maxHp;
  p.shield = p.maxShield;
  p.ammo = p.maxAmmo;
  if ((levels[SCATTER_GUN.id] ?? 0) > 0 && !p.weapons.includes(SCATTER_GUN.id)) p.weapons.push(SCATTER_GUN.id);
}
